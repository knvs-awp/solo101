import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/mysql2';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import { create_database } from '../../src/db/client.js';
import { profiles } from '../../src/db/schema.js';

// integration tests need a real mysql 8 server, configured separately from backend/.env
// so that running them can never touch the development database
export const test_database_url = process.env['TEST_DATABASE_URL'];

export function skip_reason(): string | false {
  if (!test_database_url) return 'set TEST_DATABASE_URL to run integration tests';
  const name = new URL(test_database_url).pathname.slice(1);
  // the helpers below truncate tables, so only databases named *_test are accepted
  if (!name.endsWith('_test')) {
    throw new Error(`TEST_DATABASE_URL must point at a database whose name ends in _test (got "${name}")`);
  }
  return false;
}

export function open_test_database() {
  return create_database(test_database_url);
}

// applies the committed migration files, the same way db:migrate does
export async function apply_migrations(db: ReturnType<typeof open_test_database>['db']) {
  await migrate(db, {
    migrationsFolder: fileURLToPath(new URL('../../drizzle', import.meta.url)),
  });
}

export async function clear_profiles(db: ReturnType<typeof open_test_database>['db']) {
  await db.delete(profiles);
}

// drizzle wraps driver errors, so the mysql error code can sit on a nested cause
export function mysql_error(error: unknown): { code?: string; message: string } {
  let current: unknown = error;
  let message = '';
  while (current instanceof Error) {
    message += `${current.message}\n`;
    const code = (current as { code?: unknown }).code;
    if (typeof code === 'string') return { code, message };
    current = current.cause;
  }
  return { message };
}
