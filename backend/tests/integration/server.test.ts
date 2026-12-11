import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { eq } from 'drizzle-orm';
import { profiles } from '../../src/db/schema.js';
import { apply_migrations, clear_profiles, open_test_database, skip_reason, test_database_url } from './setup.js';

const root = fileURLToPath(new URL('../..', import.meta.url));

async function free_port(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address() as { port: number };
      probe.close(() => resolve(port));
    });
  });
}

// starts the real entry point as a child process, the way deployment runs it
async function start_server(env: Record<string, string>) {
  const port = await free_port();
  const child = spawn(process.execPath, ['--import', 'tsx', 'src/server.ts'], {
    cwd: root,
    env: { PATH: process.env['PATH'] ?? '', HOST: '127.0.0.1', PORT: String(port), ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('server did not start in time')), 15000);
    let output = '';
    child.stdout.on('data', (chunk) => {
      output += chunk;
      if (output.includes(`server listening on http://127.0.0.1:${port}`)) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`server exited early with code ${code}`));
    });
  });

  return { port, stop: () => child.kill() };
}

describe('server integration', () => {
  it('serves /api/health through the real entry point', async () => {
    const server = await start_server({});
    try {
      const response = await fetch(`http://127.0.0.1:${server.port}/api/health`);
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { status: 'ok' });
    } finally {
      server.stop();
    }
  });

  it('keeps /health working when the database is unreachable', async () => {
    // port 1 has no listener, so every connection attempt is refused
    const server = await start_server({ DATABASE_URL: 'mysql://solo101:solo101_local@127.0.0.1:1/solo101_test' });
    try {
      const response = await fetch(`http://127.0.0.1:${server.port}/health`);
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { status: 'ok' });
    } finally {
      server.stop();
    }
  });
});

// runs the real entry point with DATABASE_URL, the way deployment does
describe('server integration with a database', { skip: skip_reason() }, () => {
  it('stores and returns profiles through the real server process', async () => {
    const { db, pool } = open_test_database();
    const server = await start_server({ DATABASE_URL: test_database_url! });
    try {
      await apply_migrations(db);
      await clear_profiles(db);
      const base = `http://127.0.0.1:${server.port}/api/profiles`;

      const created = await fetch(base, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ display_name: 'Process test', country_code: 'CA' }),
      });
      assert.equal(created.status, 201);
      const profile = (await created.json()) as { id: string };

      const [row] = await db.select().from(profiles).where(eq(profiles.id, profile.id));
      assert.equal(row?.display_name, 'Process test');

      const fetched = await fetch(`${base}/${profile.id}`);
      assert.equal(fetched.status, 200);
      assert.equal(((await fetched.json()) as { country_code: string }).country_code, 'CA');
    } finally {
      server.stop();
      await clear_profiles(db);
      await pool.end();
    }
  });

  it('returns a json 500 for profile routes when DATABASE_URL is not set', async () => {
    const server = await start_server({});
    try {
      const response = await fetch(`http://127.0.0.1:${server.port}/api/profiles`);
      assert.equal(response.status, 500);
      assert.deepEqual(await response.json(), { error: 'internal server error' });
      assert.equal((await fetch(`http://127.0.0.1:${server.port}/health`)).status, 200);
    } finally {
      server.stop();
    }
  });
});
