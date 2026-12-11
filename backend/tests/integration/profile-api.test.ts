import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, describe, it, mock } from 'node:test';
import { eq } from 'drizzle-orm';
import { create_app } from '../../src/app.js';
import { create_database } from '../../src/db/client.js';
import { profiles } from '../../src/db/schema.js';
import { apply_migrations, clear_profiles, open_test_database, skip_reason } from './setup.js';

const skip = skip_reason();

// every field of profile_response in contracts/src/profile.ts
const contract_keys = ['bio', 'city', 'country_code', 'created_at', 'display_name', 'id', 'region', 'updated_at'];
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface reply {
  status: number;
  headers: Headers;
  body: any;
}

describe('profiles api over http against mysql', { skip }, () => {
  const { db, pool } = skip ? ({} as ReturnType<typeof open_test_database>) : open_test_database();
  let server: Server;
  let base_url: string;

  async function call(method: string, path: string, body?: unknown, raw?: string): Promise<reply> {
    const response = await fetch(`${base_url}${path}`, {
      method,
      ...(body !== undefined || raw !== undefined
        ? { headers: { 'content-type': 'application/json' }, body: raw ?? JSON.stringify(body) }
        : {}),
    });
    const text = await response.text();
    return { status: response.status, headers: response.headers, body: text ? JSON.parse(text) : undefined };
  }

  const create = (body: unknown) => call('POST', '/api/profiles', body);
  const count_rows = async () => (await db.select().from(profiles)).length;

  before(async () => {
    await apply_migrations(db);
    const app = create_app({ get_database: () => db });
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', resolve);
    });
    base_url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  beforeEach(async () => {
    await clear_profiles(db);
  });

  after(async () => {
    if (skip) return;
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    await pool.end();
  });

  describe('POST /api/profiles', () => {
    it('creates a profile, returns it, and stores the row', async () => {
      const result = await create({ display_name: 'Ada', bio: 'Writes engines', city: 'Kitchener', region: 'Ontario', country_code: 'CA' });

      assert.equal(result.status, 201);
      assert.deepEqual(Object.keys(result.body).sort(), contract_keys);
      assert.equal(result.headers.get('location'), `/api/profiles/${result.body.id}`);
      assert.match(result.body.id, /^[0-9a-f-]{36}$/);
      assert.equal(result.body.display_name, 'Ada');
      assert.equal(result.body.country_code, 'CA');

      const [row] = await db.select().from(profiles).where(eq(profiles.id, result.body.id));
      assert.ok(row);
      assert.equal(row.display_name, 'Ada');
      assert.equal(row.city, 'Kitchener');
      // timestamps travel as iso strings and match the stored utc times
      assert.equal(result.body.created_at, row.created_at.toISOString());
      assert.match(result.body.created_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    });

    it('defaults bio to an empty string and omitted locations to null', async () => {
      const result = await create({ display_name: 'Grace' });
      assert.equal(result.status, 201);
      assert.equal(result.body.bio, '');
      assert.equal(result.body.city, null);
      assert.equal(result.body.region, null);
      assert.equal(result.body.country_code, null);
    });

    it('trims surrounding whitespace from names and locations', async () => {
      const result = await create({ display_name: '  Ada  ', city: ' Waterloo ' });
      assert.equal(result.body.display_name, 'Ada');
      assert.equal(result.body.city, 'Waterloo');
    });

    it('accepts multibyte names within the character limit', async () => {
      const name = '🐟'.repeat(80);
      const result = await create({ display_name: name });
      assert.equal(result.status, 201);
      assert.equal(result.body.display_name, name);
    });

    it('gives each created profile a different id', async () => {
      const first = await create({ display_name: 'A' });
      const second = await create({ display_name: 'B' });
      assert.notEqual(first.body.id, second.body.id);
      assert.equal(await count_rows(), 2);
    });

    const invalid: [string, unknown, RegExp][] = [
      ['a missing display_name', {}, /display_name is required/],
      ['a blank display_name', { display_name: '   ' }, /display_name must not be blank/],
      ['a non-string display_name', { display_name: 5 }, /display_name is required/],
      ['a display_name over 80 characters', { display_name: 'a'.repeat(81) }, /at most 80/],
      ['a bio over 500 characters', { display_name: 'X', bio: 'b'.repeat(501) }, /bio must be at most 500/],
      ['a non-string bio', { display_name: 'X', bio: 7 }, /bio must be a string/],
      ['a blank city', { display_name: 'X', city: '  ' }, /city must not be blank/],
      ['a blank region', { display_name: 'X', region: '' }, /region must not be blank/],
      ['a city over 100 characters', { display_name: 'X', city: 'c'.repeat(101) }, /city must be at most 100/],
      ['a lowercase country_code', { display_name: 'X', country_code: 'ca' }, /country_code must be two uppercase/],
      ['a three letter country_code', { display_name: 'X', country_code: 'CAN' }, /country_code must be two uppercase/],
      ['a non-string country_code', { display_name: 'X', country_code: 12 }, /country_code must be two uppercase/],
      ['an unknown field', { display_name: 'X', id: 'custom' }, /id is not a profile field/],
      ['an array body', [{ display_name: 'X' }], /body must be a json object/],
    ];

    for (const [label, body, message] of invalid) {
      it(`rejects ${label} with 400 and stores nothing`, async () => {
        const result = await create(body);
        assert.equal(result.status, 400);
        assert.equal(result.body.error, 'invalid profile');
        assert.match(result.body.details.join('\n'), message);
        assert.equal(await count_rows(), 0);
      });
    }

    it('reports every problem at once', async () => {
      const result = await create({ display_name: '', country_code: 'x' });
      assert.equal(result.status, 400);
      assert.equal(result.body.details.length, 2);
    });

    it('rejects malformed json with 400', async () => {
      const result = await call('POST', '/api/profiles', undefined, '{"display_name": ');
      assert.equal(result.status, 400);
      assert.equal(result.body.error, 'invalid request body');
      assert.equal(await count_rows(), 0);
    });

    it('rejects top-level json that is not an object or array', async () => {
      // the json parser is strict, so these never reach profile validation
      for (const raw of ['null', '"text"', '42', 'true']) {
        const result = await call('POST', '/api/profiles', undefined, raw);
        assert.equal(result.status, 400, raw);
        assert.equal(result.body.error, 'invalid request body', raw);
      }
      assert.equal(await count_rows(), 0);
    });

    it('rejects a request with no json body', async () => {
      const response = await fetch(`${base_url}/api/profiles`, { method: 'POST' });
      assert.equal(response.status, 400);
      assert.equal(await count_rows(), 0);
    });

    it('rejects a body over 16kb with 413', async () => {
      const result = await create({ display_name: 'X', bio: 'b'.repeat(20000) });
      assert.equal(result.status, 413);
      assert.equal(await count_rows(), 0);
    });
  });

  describe('GET /api/profiles/:id', () => {
    it('returns a stored profile', async () => {
      const created = await create({ display_name: 'Linus', city: 'Helsinki', country_code: 'FI' });
      const result = await call('GET', `/api/profiles/${created.body.id}`);
      assert.equal(result.status, 200);
      assert.deepEqual(result.body, created.body);
    });

    it('returns 404 json for an id that does not exist', async () => {
      const result = await call('GET', '/api/profiles/123e4567-e89b-42d3-a456-426614174000');
      assert.equal(result.status, 404);
      assert.deepEqual(result.body, { error: 'not found' });
    });

    it('returns 404 json for an id that is not a uuid', async () => {
      const result = await call('GET', '/api/profiles/not-a-uuid');
      assert.equal(result.status, 404);
      assert.deepEqual(result.body, { error: 'not found' });
    });

    it('returns a profile inserted directly in the database', async () => {
      await db.insert(profiles).values({ id: '11111111-1111-4111-8111-111111111111', display_name: 'Direct' });
      const result = await call('GET', '/api/profiles/11111111-1111-4111-8111-111111111111');
      assert.equal(result.status, 200);
      assert.equal(result.body.display_name, 'Direct');
    });
  });

  describe('GET /api/profiles', () => {
    it('returns an empty array when there are no profiles', async () => {
      const result = await call('GET', '/api/profiles');
      assert.equal(result.status, 200);
      assert.deepEqual(result.body, []);
    });

    it('returns every profile, oldest first', async () => {
      await create({ display_name: 'First' });
      await sleep(10);
      await create({ display_name: 'Second' });
      await sleep(10);
      await create({ display_name: 'Third' });

      const result = await call('GET', '/api/profiles');
      assert.equal(result.status, 200);
      assert.deepEqual(result.body.map((p: { display_name: string }) => p.display_name), ['First', 'Second', 'Third']);
      for (const profile of result.body) assert.deepEqual(Object.keys(profile).sort(), contract_keys);
    });
  });

  describe('PUT /api/profiles/:id', () => {
    it('replaces the fields, keeps created_at, and moves updated_at forward', async () => {
      const created = await create({ display_name: 'Before', bio: 'old', city: 'Toronto', country_code: 'CA' });
      await sleep(25);
      const result = await call('PUT', `/api/profiles/${created.body.id}`, {
        display_name: 'After', bio: 'new', city: 'Guelph', region: 'Ontario', country_code: 'CA',
      });

      assert.equal(result.status, 200);
      assert.equal(result.body.id, created.body.id);
      assert.equal(result.body.display_name, 'After');
      assert.equal(result.body.city, 'Guelph');
      assert.equal(result.body.created_at, created.body.created_at);
      assert.ok(Date.parse(result.body.updated_at) > Date.parse(created.body.updated_at));

      const [row] = await db.select().from(profiles).where(eq(profiles.id, created.body.id));
      assert.equal(row!.display_name, 'After');
      assert.equal(row!.bio, 'new');
      assert.equal(row!.updated_at.toISOString(), result.body.updated_at);
    });

    it('clears optional fields that the request omits or sets to null', async () => {
      const created = await create({ display_name: 'Full', bio: 'text', city: 'A', region: 'B', country_code: 'CA' });
      const result = await call('PUT', `/api/profiles/${created.body.id}`, { display_name: 'Full', city: null });
      assert.equal(result.status, 200);
      assert.equal(result.body.bio, '');
      assert.equal(result.body.city, null);
      assert.equal(result.body.region, null);
      assert.equal(result.body.country_code, null);
    });

    it('does not change other profiles', async () => {
      const target = await create({ display_name: 'Target' });
      const other = await create({ display_name: 'Other' });
      await call('PUT', `/api/profiles/${target.body.id}`, { display_name: 'Changed' });
      assert.deepEqual((await call('GET', `/api/profiles/${other.body.id}`)).body, other.body);
    });

    it('rejects invalid data with 400 and leaves the row unchanged', async () => {
      const created = await create({ display_name: 'Keep', city: 'Kitchener' });
      const result = await call('PUT', `/api/profiles/${created.body.id}`, { display_name: '  ', city: 'Elsewhere' });
      assert.equal(result.status, 400);
      assert.equal(result.body.error, 'invalid profile');
      assert.deepEqual((await call('GET', `/api/profiles/${created.body.id}`)).body, created.body);
    });

    it('returns 404 for an id that does not exist and creates nothing', async () => {
      const result = await call('PUT', '/api/profiles/123e4567-e89b-42d3-a456-426614174000', { display_name: 'Ghost' });
      assert.equal(result.status, 404);
      assert.equal(await count_rows(), 0);
    });

    it('returns 404 for an id that is not a uuid', async () => {
      const result = await call('PUT', '/api/profiles/nope', { display_name: 'X' });
      assert.equal(result.status, 404);
    });
  });

  describe('DELETE /api/profiles/:id', () => {
    it('deletes the profile and returns 204 with no body', async () => {
      const created = await create({ display_name: 'Gone' });
      const result = await call('DELETE', `/api/profiles/${created.body.id}`);
      assert.equal(result.status, 204);
      assert.equal(result.body, undefined);
      assert.equal(await count_rows(), 0);
      assert.equal((await call('GET', `/api/profiles/${created.body.id}`)).status, 404);
    });

    it('only deletes the requested profile', async () => {
      const target = await create({ display_name: 'Target' });
      const other = await create({ display_name: 'Other' });
      await call('DELETE', `/api/profiles/${target.body.id}`);
      assert.deepEqual((await call('GET', '/api/profiles')).body, [other.body]);
    });

    it('returns 404 the second time the same profile is deleted', async () => {
      const created = await create({ display_name: 'Once' });
      assert.equal((await call('DELETE', `/api/profiles/${created.body.id}`)).status, 204);
      assert.equal((await call('DELETE', `/api/profiles/${created.body.id}`)).status, 404);
    });

    it('returns 404 for an id that is not a uuid', async () => {
      assert.equal((await call('DELETE', '/api/profiles/nope')).status, 404);
    });
  });

  describe('full lifecycle', () => {
    it('creates, reads, lists, updates, and deletes through the api', async () => {
      const created = await create({ display_name: 'Lifecycle', country_code: 'US' });
      assert.equal(created.status, 201);
      const id = created.body.id;

      assert.deepEqual((await call('GET', `/api/profiles/${id}`)).body, created.body);
      assert.equal((await call('GET', '/api/profiles')).body.length, 1);

      const updated = await call('PUT', `/api/profiles/${id}`, { display_name: 'Lifecycle 2', country_code: 'CA' });
      assert.equal(updated.body.country_code, 'CA');
      assert.equal((await call('GET', `/api/profiles/${id}`)).body.display_name, 'Lifecycle 2');

      assert.equal((await call('DELETE', `/api/profiles/${id}`)).status, 204);
      assert.deepEqual((await call('GET', '/api/profiles')).body, []);
    });
  });

  describe('routing and errors', () => {
    it('returns json 404 for unknown api paths', async () => {
      const result = await call('GET', '/api/does-not-exist');
      assert.equal(result.status, 404);
      assert.deepEqual(result.body, { error: 'not found' });
    });

    it('returns json 404 for unsupported methods on a profile', async () => {
      const created = await create({ display_name: 'X' });
      const result = await call('PATCH', `/api/profiles/${created.body.id}`, { display_name: 'Y' });
      assert.equal(result.status, 404);
    });

    it('keeps serving /health and /api/health', async () => {
      assert.deepEqual((await call('GET', '/health')).body, { status: 'ok' });
      assert.deepEqual((await call('GET', '/api/health')).body, { status: 'ok' });
    });
  });
});

describe('profiles api when mysql is unavailable', { skip }, () => {
  let server: Server;
  let base_url: string;
  let pool: ReturnType<typeof create_database>['pool'];

  before(async () => {
    // port 1 has no listener, so every query fails with a refused connection
    const broken = create_database('mysql://solo101:solo101_local@127.0.0.1:1/solo101_test');
    pool = broken.pool;
    const app = create_app({ get_database: () => broken.db });
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', resolve);
    });
    base_url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  after(async () => {
    if (skip) return;
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    await pool.end();
  });

  it('returns a generic 500 without leaking connection details', async () => {
    const log = mock.method(console, 'error', () => {});
    try {
      for (const [method, body] of [['GET', undefined], ['POST', { display_name: 'X' }]] as const) {
        const response = await fetch(`${base_url}/api/profiles`, {
          method,
          ...(body ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}),
        });
        const text = await response.text();
        assert.equal(response.status, 500, method);
        assert.deepEqual(JSON.parse(text), { error: 'internal server error' });
        assert.ok(!/127\.0\.0\.1|ECONNREFUSED|solo101_local/.test(text), 'response leaked connection details');
      }
      assert.ok(log.mock.callCount() >= 2, 'failures should be logged on the server');
    } finally {
      log.mock.restore();
    }
  });

  it('still answers /health', async () => {
    const response = await fetch(`${base_url}/health`);
    assert.equal(response.status, 200);
  });

  it('still returns 400 for invalid input without touching the database', async () => {
    const response = await fetch(`${base_url}/api/profiles`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ display_name: '' }),
    });
    assert.equal(response.status, 400);
  });
});
