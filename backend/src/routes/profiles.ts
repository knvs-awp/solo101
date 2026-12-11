import { randomUUID } from 'node:crypto';
import { asc, eq } from 'drizzle-orm';
import express from 'express';
import type { database } from '../db/client.js';
import { profiles, type profile_record } from '../db/schema.js';

// these mirror profile_update and profile_response in contracts/src/profile.ts
interface profile_fields {
  display_name: string;
  bio: string;
  city: string | null;
  region: string | null;
  country_code: string | null;
}

interface profile_json extends profile_fields {
  id: string;
  created_at: string;
  updated_at: string;
}

const field_names = ['display_name', 'bio', 'city', 'region', 'country_code'];
const uuid_pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// the database counts characters, so emoji count once here as well
function length_of(value: string): number {
  return [...value].length;
}

function optional_text(body: Record<string, unknown>, name: string, max: number, errors: string[]): string | null {
  const value = body[name];
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') {
    errors.push(`${name} must be a string or null`);
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) errors.push(`${name} must not be blank`);
  else if (length_of(trimmed) > max) errors.push(`${name} must be at most ${max} characters`);
  return trimmed;
}

// checks a request body against the same rules as the database constraints,
// so clients get a readable 400 instead of a database error
export function parse_profile_fields(body: unknown): { value: profile_fields } | { errors: string[] } {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { errors: ['body must be a json object'] };
  }
  const input = body as Record<string, unknown>;
  const errors: string[] = [];

  for (const key of Object.keys(input)) {
    if (!field_names.includes(key)) errors.push(`${key} is not a profile field`);
  }

  let display_name = '';
  if (typeof input['display_name'] !== 'string') {
    errors.push('display_name is required and must be a string');
  } else {
    display_name = input['display_name'].trim();
    if (display_name.length === 0) errors.push('display_name must not be blank');
    else if (length_of(display_name) > 80) errors.push('display_name must be at most 80 characters');
  }

  let bio = '';
  if (input['bio'] !== undefined) {
    if (typeof input['bio'] !== 'string') errors.push('bio must be a string');
    else {
      bio = input['bio'];
      if (length_of(bio) > 500) errors.push('bio must be at most 500 characters');
    }
  }

  const city = optional_text(input, 'city', 100, errors);
  const region = optional_text(input, 'region', 100, errors);

  let country_code: string | null = null;
  const code = input['country_code'];
  if (code !== undefined && code !== null) {
    if (typeof code !== 'string' || !/^[A-Z]{2}$/.test(code)) {
      errors.push('country_code must be two uppercase letters or null');
    } else {
      country_code = code;
    }
  }

  if (errors.length > 0) return { errors };
  return { value: { display_name, bio, city, region, country_code } };
}

function to_json(row: profile_record): profile_json {
  return {
    id: row.id,
    display_name: row.display_name,
    bio: row.bio,
    city: row.city,
    region: row.region,
    country_code: row.country_code,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  };
}

// the database is looked up per request, so /health never needs mysql
export function profiles_router(get_database: () => database) {
  const router = express.Router();
  router.use(express.json({ limit: '16kb' }));

  router.get('/', async (_request, response) => {
    const rows = await get_database().select().from(profiles).orderBy(asc(profiles.created_at), asc(profiles.id));
    response.status(200).json(rows.map(to_json));
  });

  router.post('/', async (request, response) => {
    const parsed = parse_profile_fields(request.body);
    if ('errors' in parsed) {
      response.status(400).json({ error: 'invalid profile', details: parsed.errors });
      return;
    }
    const db = get_database();
    const id = randomUUID();
    await db.insert(profiles).values({ id, ...parsed.value });
    const [row] = await db.select().from(profiles).where(eq(profiles.id, id));
    response.status(201).location(`/api/profiles/${id}`).json(to_json(row!));
  });

  router.get('/:id', async (request, response) => {
    const id = request.params.id;
    const [row] = uuid_pattern.test(id)
      ? await get_database().select().from(profiles).where(eq(profiles.id, id))
      : [];
    if (!row) {
      response.status(404).json({ error: 'not found' });
      return;
    }
    response.status(200).json(to_json(row));
  });

  // put replaces every editable field, so omitted optional fields are cleared
  router.put('/:id', async (request, response) => {
    const id = request.params.id;
    if (!uuid_pattern.test(id)) {
      response.status(404).json({ error: 'not found' });
      return;
    }
    const parsed = parse_profile_fields(request.body);
    if ('errors' in parsed) {
      response.status(400).json({ error: 'invalid profile', details: parsed.errors });
      return;
    }
    const db = get_database();
    await db.update(profiles).set({ ...parsed.value, updated_at: new Date() }).where(eq(profiles.id, id));
    const [row] = await db.select().from(profiles).where(eq(profiles.id, id));
    if (!row) {
      response.status(404).json({ error: 'not found' });
      return;
    }
    response.status(200).json(to_json(row));
  });

  router.delete('/:id', async (request, response) => {
    const id = request.params.id;
    if (!uuid_pattern.test(id)) {
      response.status(404).json({ error: 'not found' });
      return;
    }
    const db = get_database();
    const [existing] = await db.select().from(profiles).where(eq(profiles.id, id));
    if (!existing) {
      response.status(404).json({ error: 'not found' });
      return;
    }
    await db.delete(profiles).where(eq(profiles.id, id));
    response.status(204).end();
  });

  return router;
}
