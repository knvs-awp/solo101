import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { getTableConfig } from 'drizzle-orm/mysql-core';
import { profiles } from '../src/db/schema.js';

const drizzle_dir = fileURLToPath(new URL('../drizzle/', import.meta.url));
const read = (relative: string) => readFileSync(drizzle_dir + relative, 'utf8');

const journal = JSON.parse(read('meta/_journal.json'));
const tags: string[] = journal.entries.map((entry: { tag: string }) => entry.tag);
// later migrations add columns, so the checks look at every migration together
const sql = tags.map((tag) => read(`${tag}.sql`)).join('\n');
const config = getTableConfig(profiles);

describe('migrations', () => {
  it('journals the migrations in order and their sql files exist', () => {
    assert.equal(journal.dialect, 'mysql');
    assert.equal(tags[0], '0000_create_profiles');
    tags.forEach((tag, index) => {
      assert.ok(tag.startsWith(String(index).padStart(4, '0')), `${tag} is out of order`);
      assert.ok(read(`${tag}.sql`).length > 0, `${tag}.sql is empty`);
    });
  });

  it('creates the profiles table', () => {
    assert.match(sql, /CREATE TABLE `profiles`/);
  });

  it('includes every schema column', () => {
    for (const c of config.columns) {
      assert.ok(sql.includes(`\`${c.name}\``), `missing column ${c.name}`);
    }
  });

  it('includes every schema check constraint', () => {
    for (const check of config.checks) {
      assert.ok(sql.includes(`CONSTRAINT \`${check.name}\` CHECK`), `missing check ${check.name}`);
    }
  });

  it('keeps the primary key on id', () => {
    assert.match(sql, /PRIMARY KEY\(`id`\)/);
  });

  it('keeps the snapshot in sync with the schema columns', () => {
    // the newest snapshot describes the schema after every migration
    const latest = tags[tags.length - 1]!.slice(0, 4);
    const snapshot = JSON.parse(read(`meta/${latest}_snapshot.json`));
    const snapshot_columns = Object.keys(snapshot.tables.profiles.columns).sort();
    assert.deepEqual(snapshot_columns, config.columns.map((c) => c.name).sort());
  });
});