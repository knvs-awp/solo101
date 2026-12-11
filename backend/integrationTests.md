# backend integration tests

these tests run against a real mysql 8 server and send real http requests through express and drizzle into the database

they are separate from `npm test` so the unit suite keeps working without mysql

## setup

create a database for tests. its name must end in `_test`, because the tests delete rows in the `profiles` table

```sql
CREATE DATABASE solo101_test CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_as_cs;
GRANT ALL PRIVILEGES ON solo101_test.* TO 'solo101'@'localhost';
GRANT ALL PRIVILEGES ON solo101_test.* TO 'solo101'@'127.0.0.1';
```

## run

```powershell
$env:TEST_DATABASE_URL = "mysql://solo101:solo101_local@127.0.0.1:3306/solo101_test"
npm run test:integration
```

without `TEST_DATABASE_URL`, the database tests are skipped and only the server tests that need no database run

the suite applies the committed migrations at startup, so it always tests the real schema
test files run one at a time because they share one database

## the profiles api

| method and path | success | errors |
| --- | --- | --- |
| `POST /api/profiles` | 201, the new profile, `Location` header | 400 invalid body, 413 body over 16kb |
| `GET /api/profiles` | 200, array of profiles, oldest first | |
| `GET /api/profiles/:id` | 200, the profile | 404 unknown or malformed id |
| `PUT /api/profiles/:id` | 200, the updated profile | 400 invalid body, 404 unknown id |
| `DELETE /api/profiles/:id` | 204, no body | 404 unknown id |

- request bodies use the `profile_update` shape and responses use `profile_response` from `contracts/`
- `bio` defaults to an empty string and omitted location fields become `null`
- `PUT` replaces every editable field, so omitted optional fields are cleared
- names and locations are trimmed, and unknown fields are rejected
- database failures return a generic 500 with no connection details

there is no authentication yet, because the schema has no owner column and the auth0 settings are not in the repo

## what the tests cover

- `database.test.ts`: drizzle reads and writes, generated uuid ids, defaults, utc timestamps, every check constraint, column length limits, and migration idempotency
- `profiles-api.test.ts`: every endpoint over http with the database rows checked directly, validation for each field, malformed and oversized json, 404s, a full create-read-update-delete lifecycle, response shape against the contract, and generic 500s when mysql is unreachable
- `server.test.ts`: the real `src/server.ts` process serving `/health` and `/api/health`, storing and returning profiles with `DATABASE_URL` set, and returning a json 500 when it is not set

## notes

- mysql 8.0.16 or newer is required. mariadb cannot apply the migration because it rejects `regexp_like` in check constraints
- new database-backed routes should get tests in `tests/integration/`, reusing the helpers in `setup.ts`
