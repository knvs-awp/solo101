# deployment

## backend server

The backend server was created through the AWS Console in the `knvs-awp` project account.

| setting | value |
| --- | --- |
| region | US East (Ohio), `us-east-2` |
| instance name | `solo101-backend` |
| operating system | Amazon Linux 2023, x86_64 |
| instance type | `t3.micro` |
| security group | `solo101-backend-sg` |
| IAM role | `solo101-ec2-role` |
| management access | AWS Systems Manager Session Manager |

The IAM role uses EC2 as its trusted service and includes the
`AmazonSSMManagedInstanceCore` policy. Attach it through **Advanced details → IAM
instance profile** when launching the server.

Session Manager uses an agent on the server and IAM permissions to provide
terminal access. It does not require an SSH key pair or an inbound port 22 rule.
The server needs outbound HTTPS access to the Systems Manager endpoints.

## browser access

1. Open **EC2 → Instances** in the project account and Ohio region.
2. Select `solo101-backend` and choose **Connect**.
3. Under **In web browser**, select **SSM Session Manager** and choose **Connect**.

The instance passed all three status checks and browser terminal access was
verified.

## backend runtime

In the Session Manager browser terminal, install Node.js 22 and npm from the
Amazon Linux packages, then select Node.js 22 as the default:

```bash
sudo dnf install -y nodejs22 nodejs22-npm
sudo alternatives --set node /usr/bin/node-22
```

Check the installed versions:

```bash
node --version
npm --version
```

Verified on the server: Node.js `22.23.5` and npm `10.9.9`. These satisfy the
project's `node: 22.x` and `npm: >=10` engine requirements in `package.json`.

## database

The RDS MySQL instance was created through the AWS Console.

| setting | value |
| --- | --- |
| DB instance identifier | `solo101-db` |
| initial database name | `solo101` |
| engine | MySQL Community `8.4.11` |
| instance class | `db.t4g.micro` |
| deployment | Single-AZ, `us-east-2a` |
| storage | 20 GiB, General Purpose SSD (`gp2`) |
| encryption | enabled, using `aws/rds` |
| endpoint | `solo101-db.cnmg2waqwhtg.us-east-2.rds.amazonaws.com` |
| port | `3306` |

RDS confirmed automatic network connectivity with `solo101-backend`. It assigned
`rds-ec2-1` to the database and `ec2-rds-1` to the EC2 instance to allow database
traffic. An administrator SQL connection from EC2 to `solo101` was verified.

## database terminal access

In the EC2 Session Manager terminal, install the MySQL-compatible client and
download the RDS certificate bundle:

```bash
sudo dnf install -y mariadb105
curl -fsSL https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem -o "$HOME/global-bundle.pem"
```

Connect using the client's certificate verification options:

```bash
mysql \
  --host=solo101-db.cnmg2waqwhtg.us-east-2.rds.amazonaws.com \
  --port=3306 --user=admin --password \
  --ssl --ssl-ca="$HOME/global-bundle.pem" \
  --ssl-verify-server-cert \
  --database=solo101 --connect-timeout=10
```

Enter the database password at the prompt. The connection was verified against
MySQL `8.4.11`, with `solo101` selected. The `admin` account is for initial setup.
the application will use a separate database account with restricted permissions.

Read-only SQL checks for the selected database, session encryption, and tables:

```sql
SELECT DATABASE()\G
SHOW SESSION STATUS LIKE 'Ssl_cipher'\G
SHOW TABLES\G
```

Verified results: `DATABASE()` returned `solo101`, the session cipher was
`TLS_AES_256_GCM_SHA384`, and the table list was empty before application
migrations.

Public accessibility was checked separately in AWS CloudShell:

```bash
aws rds describe-db-instances --region us-east-2 --db-instance-identifier solo101-db --query "DBInstances[0].PubliclyAccessible" --output text --no-cli-pager
```

The result was `False`, confirming that the RDS instance is not publicly
accessible.

## backend database account

Run the statements in `backend/sql/setup-production.sql` once in the RDS
administrator SQL session. The first statement creates `solo101_app` and returns
its generated password. Save that password privately for the backend's runtime
configuration.

This account requires encrypted connections and has `SELECT`, `INSERT`, `UPDATE`,
and `DELETE` privileges on `solo101.*`. Schema migrations use a separate login
with permission to change tables. The grants and a TLS login as `solo101_app`
were verified from EC2.

To replace the password, run `ALTER USER 'solo101_app'@'%' IDENTIFIED BY RANDOM
PASSWORD` as `admin`, paste the generated value into the `/solo101/prod/db-password`
parameter, and restart `solo101-backend`. `solo101_app` and `admin` have separate
passwords. Only `admin` can run migrations.

## frontend storage

The frontend bucket was created through the AWS Console:

| setting | value |
| --- | --- |
| bucket | `solo101-frontend-knvs-awp-391742238993-us-east-2-an` |
| region | `us-east-2` |
| type | general purpose, account regional namespace |
| object ownership | bucket owner enforced, ACLs disabled |
| block all public access | enabled |
| versioning | disabled |
| default encryption | SSE-S3 |

The frontend build completed successfully. The contents of `frontend/dist/`
were uploaded manually to the bucket root: `index.html` and the `assets/`
directory. CloudFront serves the files publicly through the private S3 origin.

## frontend distribution

The CloudFront standard distribution was created with the S3 origin and automatic
private-bucket access enabled:

| setting | value |
| --- | --- |
| name | `solo101-web` |
| distribution ID | `E1X521FL3327X8` |
| domain | `d3w0xbq9l7a6rf.cloudfront.net` |
| ARN | `arn:aws:cloudfront::391742238993:distribution/E1X521FL3327X8` |
| custom domain | none |
| AWS WAF add-on | disabled |

The homepage now serves the built `index.html`. Verified delivery checks:

- HTTPS homepage: HTTP 200, `text/html`.
- Referenced JavaScript and CSS assets: HTTP 200 with the expected content types.
- HTTP homepage: HTTP 301 redirect to HTTPS.
- Anonymous direct S3 access to `index.html`: HTTP 403.

GitHub Actions now publishes the frontend when changes reach `main`.

## frontend deployment permissions

The GitHub OIDC identity provider `token.actions.githubusercontent.com` was
created in IAM.

The customer-managed IAM policy `solo101-frontend-deploy` was created from
`infra/iam/frontend-deploy-permissions.json`. It scopes file uploads to the frontend
bucket and cache invalidation to distribution `E1X521FL3327X8`.

GitHub reports the repository's current name as `knvs-awp/solo101`. The earlier
`awf-finalproj` URL redirects to it. The repository uses immutable OIDC subjects.
Its verified subject prefix is
`repo:knvs-awp@345533467/solo101@1453313892`. The deployment role's trust policy
must use that prefix and restrict deployment to `refs/heads/main`.

`infra/iam/frontend-deploy-trust.json` is prepared for a role named
`solo101-frontend-deploy-role`. Create it using **IAM > Roles > Create role >
Custom trust policy**, paste that trust JSON, and attach
`solo101-frontend-deploy` as its permissions policy. The user confirmed role
creation. This trust policy uses a branch subject. The deployment workflow
must not add a GitHub environment without updating the trust policy to match.

## automatic frontend updates

The existing checks job still typechecks and builds all workspaces. On pushes
to `main` in this repository, it saves the frontend build as an artifact. A
separate deployment job downloads that exact build, assumes
`solo101-frontend-deploy-role` through OIDC, and publishes it to S3.

Assets are uploaded before `index.html`. Previous assets are retained for
already-open pages. The job invalidates CloudFront's cache, waits for completion,
and checks that the served `index.html` matches the build artifact. Production
runs finish before the next run publishes. Branch and pull-request checks do
not deploy. The workflow also supports a manual run against `main` through the
GitHub Actions UI once the workflow is on the default branch.

Local validation passed: actionlint, Bash syntax checks for both deployment
scripts, workspace typechecking, and the full workspace build.

The [production Auth0 release](https://github.com/knvs-awp/solo101/actions/runs/48899435766)
verified both the frontend and backend deployment jobs.

## production backend startup

The Parameter Store SecureString `/solo101/prod/db-password` was created in
`us-east-2` with the `aws/ssm` encryption key. It holds the `solo101_app` password.
The EC2 role was given `ssm:GetParameter` access to that parameter. Retrieval with
decryption was verified from the EC2 Session Manager terminal without displaying
the value.

The startup files are installed on EC2 and the service is running:

- `backend/src/production-config.ts` retrieves the password using the AWS CLI and
  the instance role, then builds the connection URL with encoded credentials.
- `backend/src/start-production.ts` requires production TLS, checks the database
  connection with `SELECT 1`, closes the check connection, and starts Express.
- `infra/ec2/backend.env.example` contains the non-secret server settings.
- `infra/ec2/solo101-backend.service` runs Node as the `solo101` service user and
  restarts it after a failure or server reboot once the service is enabled.

The production launcher does not read a local `.env` file or run schema migrations.
Its errors report the failed startup stage without printing AWS responses,
database errors, or credentials. The regular local development commands are
unchanged.

Before installing the service, prepare these locations on EC2:

| location | purpose |
| --- | --- |
| `/opt/solo101/current/` | repository files, installed workspace dependencies, and compiled backend and contracts |
| `/etc/solo101/backend.env` | settings copied from `infra/ec2/backend.env.example` |
| `/etc/solo101/global-bundle.pem` | downloaded RDS CA bundle, readable by the service user |
| `/etc/systemd/system/solo101-backend.service` | installed service unit |

Create a dedicated `solo101` Linux user and group before starting the service.
Keep the application files and configuration owned by root and readable by the
service user. Verify that `/usr/bin/node` selects Node.js 22 and that the AWS CLI
is available on the service's PATH. The service uses the EC2 instance role rather
than a developer's AWS profile or access keys.

The certificate was initially downloaded to
`/home/ssm-user/global-bundle.pem`. The service blocks access to home directories,
so install the public CA bundle at `/etc/solo101/global-bundle.pem` and use that
path in the production configuration. Do not copy a database password into the
configuration file.

Build from the repository root with `npm ci` and `npm run build`. Build as a
regular deployment user before installing files in the root-owned application
directory. Workspace dependencies and the compiled `contracts/dist/` directory
must be present with `backend/dist/`.

Once the files are installed, load and start the service from Session Manager:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now solo101-backend
sudo systemctl status solo101-backend --no-pager
curl --fail http://127.0.0.1:3000/health
```

Startup logs are available with:

```bash
sudo journalctl -u solo101-backend -n 50 --no-pager
```

The startup connection check does not verify that migrations or app tables exist.
Apply schema changes separately with a privileged migration login.

Local validation passed: workspace typechecking and builds, plus
`npm run test:production-config --workspace ./backend`. The tests cover generated
password punctuation, missing configuration, invalid connection settings, and
empty passwords.

Verified on EC2: the service starts as `solo101`, reads the password from
Parameter Store, connects to RDS over TLS, and `/health` returns
`{"status":"ok"}`.

## database migrations

Migrations run from the build directory on EC2 as `admin`. Enter the password at
the prompt, in a separate step before running the migration:

```bash
cd ~/solo101-build/backend
read -rsp "admin password: " migration_password
echo
```

```bash
encoded_password=$(printf '%s' "$migration_password" | node -e 'process.stdout.write(encodeURIComponent(require("node:fs").readFileSync(0, "utf8")))')
unset migration_password
DATABASE_URL="mysql://admin:$encoded_password@solo101-db.cnmg2waqwhtg.us-east-2.rds.amazonaws.com:3306/solo101" \
  NODE_ENV=production DATABASE_SSL_CA_FILE="$HOME/global-bundle.pem" npm run db:migrate
unset encoded_password
```

Production has applied migrations through `0002_link_profiles_to_auth0`.

## backend updates

Apply pending migrations before merging a schema change into `main`. The
deployment workflow builds the release, restarts the backend on EC2, and
checks `/health` before keeping the new release.

AWS references: [instance launch settings](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-instance-launch-parameters.html),
[Session Manager setup](https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager-getting-started.html),
[Node.js on Amazon Linux](https://docs.aws.amazon.com/linux/al2023/ug/nodejs.html),
[S3 bucket creation](https://docs.aws.amazon.com/AmazonS3/latest/userguide/create-bucket-overview.html),
[CloudFront access to S3](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html).

## public api

CloudFront forwards `/api/*` to the backend, so the site and the API share
`https://d3w0xbq9l7a6rf.cloudfront.net`. Express mounts public routes under
`/api`. `/health` stays for the deploy check on the server.

| setting | value |
| --- | --- |
| Elastic IP | `3.21.210.10`, attached to `solo101-backend` |
| CloudFront origin | `solo101-backend-ec2`, `ec2-3-21-210-10.us-east-2.compute.amazonaws.com`, HTTP port 3000 |
| CloudFront behavior | `/api/*`, HTTPS only, all methods, `Managed-CachingDisabled`, `Managed-AllViewerExceptHostHeader` |
| security group | `solo101-backend-sg` allows TCP 3000 only from `pl-b6a144df` (`com.amazonaws.global.cloudfront.origin-facing`) |
| backend host | `HOST=0.0.0.0` in `/etc/solo101/backend.env` |

Verified: `/api/health` returns `{"status":"ok"}` through CloudFront, unknown `/api`
paths return a JSON 404, and direct requests to `3.21.210.10:3000` time out.

Traffic between CloudFront and EC2 is plain HTTP. The security group admits any
CloudFront distribution, not only this one.

## production sign-in and catalogs

CloudFront serves `index.html` for frontend routes such as `/login` and
`/profile`. GitHub Actions builds the frontend with `AUTH0_DOMAIN`,
`AUTH0_CLIENT_ID`, and `AUTH0_AUDIENCE`. The backend reads the matching issuer
and audience from `/etc/solo101/backend.env`.
The Auth0 SPA uses Refresh Token Rotation to renew the browser session. Its
Refresh Token grant and the API's Allow Offline Access setting must be enabled
for renewal after the access token expires.

After migrations, load the catalogs from EC2 using the application database
account. Load gyms from [`seed-gyms.sql`](backend/sql/seed-gyms.sql). For starter
sports and badges, use only the `sports` and `badges` inserts from
[`test-data.sql`](backend/sql/test-data.sql). The rest of that file contains
local fixtures. The live `/api/sports`, `/api/gyms`, and `/api/badges` endpoints
returned 3 sports, 53 gyms, and 3 badges after seeding.
