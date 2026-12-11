import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { eq } from 'drizzle-orm';
import { profiles } from '../../src/db/schema.js';
import {
  apply_migrations, clear_profiles, mysql_error, open_test_database, skip_reason,
} from './setup.js';

const skip = skip_reason();

describe('profiles table against mysql', { skip }, () => {
  const { db, pool } = skip ? ({} as ReturnType<typeof open_test_database>) : open_test_database();

  before(async () => {
    await apply_migrations(db);
  });

  beforeEach(async () => {
    await clear_profiles(db);
  });

  after(async () => {
    if (!skip) await pool.end();
  });

  const valid = {
    display_name: 'Ada',
    bio: 'Writes engines',
    city: 'Kitchener',
    region: 'Ontario',
    country_code: 'CA',
  };

  describe('inserts and reads', () => {
    it('round-trips every field and generates a uuid id', async () => {
      await db.insert(profiles).values(valid);
      const [row] = await db.select().from(profiles);

      assert.match(row.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      assert.equal(row.display_name, valid.display_name);
      assert.equal(row.bio, valid.bio);
      assert.equal(row.city, valid.city);
      assert.equal(row.region, valid.region);
      assert.equal(row.country_code, valid.country_code);
    });

    it('stores null for cleared location fields', async () => {
      await db.insert(profiles).values({ display_name: 'Grace', city: null, region: null, country_code: null });
      const [row] = await db.select().from(profiles);
      assert.equal(row.city, null);
      assert.equal(row.region, null);
      assert.equal(row.country_code, null);
    });

    it('defaults bio to an empty string when omitted', async () => {
      await db.insert(profiles).values({ display_name: 'Linus' });
      const [row] = await db.select().from(profiles);
      assert.equal(row.bio, '');
    });

    it('gives each profile a distinct id', async () => {
      await db.insert(profiles).values([{ display_name: 'A' }, { display_name: 'B' }]);
      const rows = await db.select().from(profiles);
      assert.equal(new Set(rows.map((r) => r.id)).size, 2);
    });

    it('sets created_at and updated_at to the current utc time', async () => {
      const before_insert = Date.now() - 1000;
      await db.insert(profiles).values({ display_name: 'Clock' });
      const after_insert = Date.now() + 1000;
      const [row] = await db.select().from(profiles);

      // the pool is configured with timezone Z, so these must match real utc time
      for (const stamp of [row.created_at.getTime(), row.updated_at.getTime()]) {
        assert.ok(stamp >= before_insert && stamp <= after_insert, `timestamp ${new Date(stamp).toISOString()} is not current utc`);
      }
    });

    it('updates a row by id', async () => {
      await db.insert(profiles).values({ display_name: 'Before' });
      const [inserted] = await db.select().from(profiles);
      await db.update(profiles).set({ display_name: 'After', city: 'Waterloo' }).where(eq(profiles.id, inserted.id));

      const [row] = await db.select().from(profiles).where(eq(profiles.id, inserted.id));
      assert.equal(row.display_name, 'After');
      assert.equal(row.city, 'Waterloo');
    });

    it('deletes a row by id', async () => {
      await db.insert(profiles).values({ display_name: 'Gone' });
      const [inserted] = await db.select().from(profiles);
      await db.delete(profiles).where(eq(profiles.id, inserted.id));
      assert.equal((await db.select().from(profiles)).length, 0);
    });
  });

  describe('check constraints reject invalid data', () => {
    const rejected: [string, Record<string, unknown>, string][] = [
      ['blank display_name', { display_name: '   ' }, 'profiles_display_name_not_blank'],
      ['blank city', { display_name: 'X', city: '  ' }, 'profiles_city_not_blank'],
      ['blank region', { display_name: 'X', region: '' }, 'profiles_region_not_blank'],
      ['lowercase country code', { display_name: 'X', country_code: 'ca' }, 'profiles_country_code_format'],
      ['numeric country code', { display_name: 'X', country_code: '12' }, 'profiles_country_code_format'],
    ];

    for (const [label, values, constraint] of rejected) {
      it(`rejects ${label}`, async () => {
        await assert.rejects(db.insert(profiles).values(values as never), (error: unknown) => {
          const { code, message } = mysql_error(error);
          assert.equal(code, 'ER_CHECK_CONSTRAINT_VIOLATED', message);
          assert.match(message, new RegExp(constraint));
          return true;
        });
        assert.equal((await db.select().from(profiles)).length, 0);
      });
    }

    it('accepts a valid two letter uppercase country code', async () => {
      await db.insert(profiles).values({ display_name: 'X', country_code: 'DE' });
      assert.equal((await db.select().from(profiles))[0].country_code, 'DE');
    });
  });

  describe('column length limits', () => {
    it('rejects a display_name longer than 80 characters', async () => {
      await assert.rejects(db.insert(profiles).values({ display_name: 'a'.repeat(81) }), (error: unknown) => {
        assert.equal(mysql_error(error).code, 'ER_DATA_TOO_LONG');
        return true;
      });
    });

    it('rejects a country_code longer than two characters before the format check runs', async () => {
      // varchar(2) rejects the value first, so the regex constraint is never reached
      await assert.rejects(db.insert(profiles).values({ display_name: 'X', country_code: 'CAN' }), (error: unknown) => {
        assert.equal(mysql_error(error).code, 'ER_DATA_TOO_LONG');
        return true;
      });
    });

    it('accepts a display_name of exactly 80 characters', async () => {
      await db.insert(profiles).values({ display_name: 'a'.repeat(80) });
      assert.equal((await db.select().from(profiles))[0].display_name.length, 80);
    });

    it('rejects a bio longer than 500 characters', async () => {
      await assert.rejects(db.insert(profiles).values({ display_name: 'X', bio: 'b'.repeat(501) }), (error: unknown) => {
        assert.equal(mysql_error(error).code, 'ER_DATA_TOO_LONG');
        return true;
      });
    });

    it('stores multibyte characters within the utf8mb4 character limit', async () => {
      const name = '🐟'.repeat(80);
      await db.insert(profiles).values({ display_name: name });
      assert.equal((await db.select().from(profiles))[0].display_name, name);
    });
  });
});

describe('migrations against mysql', { skip }, () => {
  const { db, pool } = skip ? ({} as ReturnType<typeof open_test_database>) : open_test_database();

  after(async () => {
    if (!skip) await pool.end();
  });

  it('applies cleanly and is idempotent when run twice', async () => {
    await apply_migrations(db);
    await apply_migrations(db);
    const [rows] = await pool.query<any[]>('SELECT COUNT(*) AS n FROM `__drizzle_migrations`');
    assert.equal(Number(rows[0].n), 1);
  });
});
