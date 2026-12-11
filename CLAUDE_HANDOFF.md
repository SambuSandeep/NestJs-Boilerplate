# Technical Handoff — nestjs-boilerplate

Audit date: 10 December 2026.

This document describes the repository as it exists on disk. It is the source of truth for continuing implementation. It was produced by reading the project files and by running the verification commands in section 8. It does not describe a planned architecture that was not built.

No application source files were changed to produce this document. `pnpm build` wrote gitignored output under `dist/`.

## 1. Project Overview

### Name and purpose

- Package name: `nestjs-boilerplate`
- Version: `0.1.0`
- Description in `package.json`: "Production-ready NestJS backend boilerplate"
- `private: true`, `license: UNLICENSED`
- There is no `README`.

The application is a NestJS HTTP API with configuration validation, PostgreSQL via Drizzle ORM, and a completed authentication module (registration, login, access and refresh JWTs, refresh rotation, logout, password reset tokens, and role/permission guards). Layers that the original roadmap places after authentication — response envelopes, Swagger, versioning, structured logging, health checks, Redis, email, and an application Docker image — are not implemented.

### Framework and architecture

- NestJS 12 on Express (`@nestjs/platform-express`).
- Feature modules under `src/modules`: `auth`, `users`, `authorization`.
- Cross-cutting code under `src/common` (decorators, enums, security helpers).
- Configuration under `src/config`, validated with Zod and loaded through `@nestjs/config`.
- Persistence under `src/database`: a `pg` pool, a Drizzle client, repositories that accept either the pool client or a transaction, SQL migrations, and a seed script.
- Global HTTP prefix: `api` (`API_PREFIX` in `src/common/constants/app.constants.ts`). There is no URI version segment.
- Authentication is deny-by-default. `JwtAuthGuard`, `RolesGuard`, and `PermissionsGuard` are registered as global `APP_GUARD` providers inside `AuthModule`, in that order. `@Public()` opts a route out of JWT authentication only.
- There is no `src/infrastructure` directory. The TypeScript path `@infrastructure/*` is reserved and unused.

### Runtime and toolchain

| Item            | Declared                                   | Observed in this audit                                    |
| --------------- | ------------------------------------------ | --------------------------------------------------------- |
| Node.js         | `engines.node`: `^22.22.3 \|\| >=24.15.0`  | `v24.14.1`                                                |
| Package manager | `packageManager`: `pnpm@12.26.0`           | pnpm `12.26.0`                                            |
| TypeScript      | `~6.0.3`                                   | `6.0.3`                                                   |
| NestJS          | `^12.6.3` (common, core, platform-express) | `12.6.3`                                                  |
| Database        | PostgreSQL, driver `pg`                    | Driver `pg@8.23.1`. Compose image `postgres:18-alpine`    |
| ORM             | `drizzle-orm`                              | `0.45.4`, dialect PostgreSQL, `drizzle-orm/node-postgres` |
| Migration tool  | `drizzle-kit`                              | `0.31.11`                                                 |

The running Node binary does not satisfy `engines.node` (`24.14.1` is older than `>=24.15.0` and is not `22.x`). pnpm still ran every script. Do not "fix" this by editing `engines` unless the target runtime is an explicit decision.

`pnpm-workspace.yaml` is not a multi-package workspace. It only sets `allowBuilds` (`argon2: true`, `@parcel/watcher: false`, `esbuild: false`).

### Major dependencies

Exact installed versions are in section 6. Roles:

- `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`: application framework and Express adapter.
- `@nestjs/config`: global configuration module. Factories live in `src/config`.
- `@nestjs/jwt`, `@nestjs/passport`, `passport`, `passport-jwt`: access-token strategy and per-call signing of access and refresh tokens.
- `argon2`: password hashing (Argon2id).
- `class-validator`, `class-transformer`: request DTO validation and string transforms. A global `ValidationPipe` is installed in `configureApp`.
- `drizzle-orm`, `pg`: SQL access. `drizzle-kit` (dev) generates migrations.
- `zod`: environment schema (`src/config/env.validation.ts`) and the seed script's own schema.
- `rxjs`, `reflect-metadata`: Nest peer requirements. Application source does not import `reflect-metadata` directly. E2E boot still succeeds.
- Jest 30, `ts-jest`, `supertest`, `@nestjs/testing`: unit, integration, and e2e tests.
- ESLint 10, typescript-eslint, Prettier 3, Husky, lint-staged: static checks and the pre-commit hook.
- `tsx`: runs `src/database/scripts/migrate.ts` and `src/database/seeds/seed.ts` in development.
- `source-map-support`: installed and not imported anywhere.

Not installed, and not used: Swagger, Terminus, Helmet, Throttler, ioredis, cache-manager, BullMQ, nodemailer, an S3 client, Pino, cookie-parser.

### Project structure

```text
NestJs-Boilerplate/
  .editorconfig
  .gitattributes
  .gitignore
  .husky/pre-commit
  .prettierrc
  .prettierignore
  .env.example                 # committed template; real env files are gitignored
  docker-compose.yml           # postgres + redis only
  docker/postgres/init/01-create-test-database.sql
  drizzle.config.ts
  eslint.config.mjs
  nest-cli.json
  package.json
  pnpm-lock.yaml
  pnpm-workspace.yaml
  tsconfig.json
  tsconfig.build.json
  src/
    main.ts
    app.module.ts
    app.setup.ts
    common/
      constants/app.constants.ts
      decorators/              # Public, Roles, Permissions, CurrentUser, IsPassword, Trim, NormalizeEmail
      enums/                   # Role, Permission
      interfaces/authenticated-user.interface.ts
      security/                # PasswordHasherService, token-hash.util, SecurityModule
    config/                    # env loader, Zod schema, app/database/auth/redis factories
    database/
      database.module.ts
      database.factory.ts
      database.service.ts
      database.types.ts
      database.constants.ts
      database.errors.ts
      decorators/inject-database.decorator.ts
      schema/                  # users, refresh_tokens, password_reset_tokens
      migrations/              # 0000_create_users, 0001_auth_tokens, meta/
      scripts/migrate.ts
      seeds/seed.ts
      seeds/users.seed.ts
    modules/
      auth/                    # controller, service, token service, JWT strategy, guard, repositories, DTOs
      authorization/           # PermissionsService, role map, roles and permissions guards
      users/                   # UsersService, UsersRepository, UserResponseDto
  test/
    jest.base.config.cjs
    jest-unit.config.cjs
    jest-integration.config.cjs
    jest-e2e.config.cjs
    setup/global-setup.ts
    unit/                      # auth, authorization, users, database, config, password hasher
    integration/database/database.service.spec.ts
    e2e/auth.e2e-spec.ts
    utils/                     # create-test-app, database helpers, factories, execution-context
```

Local gitignored env files that exist on this machine and were not read for values: `.env.development`, `.env.test`. Their keys match `.env.example` plus the three `SEED_ADMIN_*` variables. There is no `.env`.

## 2. Phase-by-Phase Implementation Status

Status is based on behavior in code and on the tests that passed in this audit, not on the presence of folders.

### Phase 1 — Initialization, toolchain, folder architecture

**Status: COMPLETE**

Implemented:

- Nest project with `nest-cli.json` (`builder: tsc`, `tsConfigPath: tsconfig.build.json`, `deleteOutDir: true`).
- Strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noUnusedLocals`, `noUnusedParameters`, `module`/`moduleResolution`: `nodenext`).
- Path aliases: `@common/*`, `@config/*`, `@database/*`, `@infrastructure/*`, `@modules/*`, `@test/*`.
- ESLint flat config with type-checked typescript-eslint, `simple-import-sort`, `no-console`, and Prettier last.
- Prettier, EditorConfig, `.gitattributes` (`eol=lf`).
- Husky `prepare` script and `.husky/pre-commit` running `pnpm exec lint-staged` then `pnpm typecheck`.
- Folder layout described in section 1.
- `pnpm-lock.yaml` is present.

Not implemented (owned by later phases, not gaps in phase 1):

- README and contributor docs (phase 10).
- `src/infrastructure/` (the alias exists so later phases can use it).
- `.vscode/extensions.json` (gitignored exception is declared; the file is absent).

Details:

- `tsconfig.build.json` includes only `src/**/*.ts`, drops Jest types, and sets `rootDir` to `./src`.
- Nest emits CommonJS because `package.json` has no `"type": "module"`. TypeScript rewrites path aliases to relative specifiers in `dist/` (verified in `dist/main.js` and `dist/app.module.js`). There is no `tsconfig-paths` runtime loader, and one is not required for `node dist/main`.
- `nest-cli.json` copies `database/migrations/**/*` into `dist`. After `pnpm build`, `dist/database/migrations` contains both SQL files and `meta/`.

Tested: `pnpm typecheck`, `pnpm lint`, and `pnpm format:check` passed. The pre-commit hook itself was not executed.

### Phase 2 — Configuration, PostgreSQL, Drizzle, migrations, database providers

**Status: COMPLETE**

Implemented:

- Env file loading order: `.env.${NODE_ENV}.local`, then `.env.${NODE_ENV}` (`getEnvFilePaths`). Existing `process.env` values are not overwritten (`process.loadEnvFile`).
- Zod schema `envSchema` / `validateEnv` in `src/config/env.validation.ts`. Empty strings are treated as unset. Invalid config throws before the app listens.
- Namespaced configs, all registered globally: `app`, `database`, `auth`, `redis`.
- `DatabaseModule` provides a `pg.Pool` (`PG_POOL`) and a Drizzle client (`DRIZZLE`), and exports `DRIZZLE` plus `DatabaseService`.
- `DatabaseService` pings with `select 1` on module init, closes the pool on shutdown, and exposes `transaction()`.
- Schema, two generated migrations, `drizzle.config.ts`, scripts `db:generate`, `db:check`, `db:studio`, `db:migrate`, `db:migrate:prod`.
- Idempotent user seed (`db:seed`, `db:seed:prod`).
- Postgres error helpers (`getPostgresError`, `isUniqueViolation`) that unwrap Drizzle's `cause` chain.
- Compose service for PostgreSQL and a first-init SQL script that creates `nestjs_boilerplate_test`.

Partially implemented:

- `redis` config is validated and registered now, but no Redis client exists. That is phase 6. The app boots without contacting Redis.
- `updated_at` is maintained by Drizzle `$onUpdate` in `src/database/schema/columns.ts`. The SQL migration only sets `DEFAULT now()`. A raw SQL update does not bump `updated_at`. There is no trigger.

Not implemented:

- Nothing else from this phase. There is no second database, no read replica, and no query-builder layer besides Drizzle.

Relevant files: `src/config/**`, `src/database/**`, `drizzle.config.ts`, `docker-compose.yml`, `docker/postgres/init/01-create-test-database.sql`, `test/integration/database/database.service.spec.ts`, `test/unit/database/**`, `test/unit/config/env.validation.spec.ts`, `test/setup/global-setup.ts`.

Tested:

- Unit tests for `validateEnv`, `DatabaseService` lifecycle (mocked), and Postgres error helpers passed.
- Integration tests passed against the test database: connect, commit, rollback, unique email, lowercase email check, column defaults.
- Jest global setup applied migrations to the test database before integration and e2e. That is evidence the migrator runs.
- `pnpm db:migrate` and `pnpm db:seed` were not executed against the development database during this audit. Both scripts are real implementations, not stubs. Whether the development database is already migrated was not queried.

Limitations:

- `databaseConfig()` calls `validateEnv`, which requires `DATABASE_URL`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`. `drizzle-kit`, `pnpm db:migrate`, and `pnpm db:seed` all fail if the JWT secrets are missing, even though those commands do not sign tokens.
- `docker/postgres/init` runs only when the Docker volume is first created. An older volume will not pick up `01-create-test-database.sql`.
- The pool `error` handler logs idle-client failures and does not exit the process.

### Phase 3 — Authentication, JWT, refresh tokens, RBAC, permissions

**Status: PARTIALLY COMPLETE**

The HTTP authentication flows are implemented and covered by unit and e2e tests. Two parts of this phase are not finished as product behavior:

- Password-reset delivery does not send email. `AuthNotificationService` logs the raw token when `NODE_ENV=development` and logs a warning without the token otherwise.
- `@Roles()` and `@Permissions()` are implemented and unit-tested, and no controller applies them. Every non-public route only requires a valid access token for an active user.

Implemented (see section 3 for the walkthrough):

- Register, login, refresh rotation with reuse detection, logout, logout-all, forgot-password token issue, reset-password.
- Separate HS256 access and refresh secrets, issuer, audience, and TTLs.
- Refresh tokens stored as SHA-256 hashes, grouped by a family id.
- Argon2id passwords with rehash-on-login.
- Passport JWT strategy, global `JwtAuthGuard`, `@Public()`, `@CurrentUser()`.
- `RolesGuard`, `PermissionsGuard`, `PermissionsService`, and the static `ROLE_PERMISSIONS` map.
- Tables `refresh_tokens` and `password_reset_tokens` in migration `0001_auth_tokens`.

Not implemented:

- Email or other delivery of reset tokens (phase 7 seam only).
- Email verification, account lockout, MFA, session listing, change-password while authenticated (distinct from reset).
- A users admin API that would exercise `users:read`, `users:create`, `users:update`, `users:delete`.
- Immediate revocation of access tokens. Logout, logout-all, and password reset revoke refresh tokens only. An access token remains valid until it expires (default 900 seconds) or the user is deactivated.
- Rate limiting, CORS, Helmet (phase 5).

Known behavior, confirmed in code:

- A correct password on a disabled account returns `403` with message `This account has been disabled`. A wrong password returns `401` with `Invalid email or password`. Unknown emails also return `401` and still run Argon2 against a dummy hash.
- Duplicate registration returns `409`.
- In development, `AuthNotificationService.sendPasswordReset` writes the reset token to the log. That is enough to complete the flow locally and is unsafe if those logs are retained. Production does not log the token and also does not send it.

Tested: `test/unit/modules/auth/**`, `test/unit/modules/authorization/guards.spec.ts`, `test/unit/modules/users/users.service.spec.ts`, `test/unit/common/password-hasher.service.spec.ts`, and `test/e2e/auth.e2e-spec.ts` (12 tests) all passed in this audit.

Missing dependencies for the unfinished part: an email transport, which belongs to phase 7. Do not add one while finishing phase 4.

### Phase 4 — Validation, exception handling, response formatting, Swagger, versioning

**Status: PARTIALLY COMPLETE**

Implemented:

- Global `ValidationPipe` in `configureApp` (`src/app.setup.ts`): `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`.
- Auth DTOs use class-validator. `RegisterDto` and `ResetPasswordDto` use `@IsPassword()`. `Trim` and `NormalizeEmail` use `class-transformer`.
- E2E covers weak passwords (`400`) and unknown properties such as a client-supplied `role` (`400`).
- Global prefix `api`.

Not implemented:

- No global exception filter. Errors use Nest's default JSON (`statusCode`, `message`, `error`).
- No response interceptor and no success envelope. Handlers return DTO instances directly.
- No Swagger / OpenAPI (`@nestjs/swagger` is not installed). No `DocumentBuilder`.
- No `app.enableVersioning`. Routes are `/api/...`, not `/api/v1/...`.
- No `ClassSerializerInterceptor`. Exclusion of `passwordHash` is done by mapping to `UserResponseDto`, not by `@Exclude()`.

This partial validation pipe is why phase 4 has already started. Continue this phase. Do not add a second `ValidationPipe`.

### Phase 5 — Logging, monitoring, security, health checks

**Status: NOT STARTED** as a platform. Incidental pieces exist and must be preserved:

- `Logger` from `@nestjs/common` is used in bootstrap, `DatabaseService`, the pool factory, `AuthService` (refresh reuse), `AuthNotificationService`, and the migrate/seed scripts.
- `app.enableShutdownHooks()` is set in `configureApp`.
- `DatabaseService` implements `OnApplicationShutdown` and ends the pool.
- Auth already has the security controls listed in section 3 (Argon2id, hashed refresh tokens, rotation, generic login errors, dummy hash). Those are phase 3, not a substitute for this phase.

Not implemented:

- Structured logging (no Pino or Winston).
- Request logging, correlation ids, metrics, tracing, error reporting.
- Helmet, CORS, `@nestjs/throttler`, cookie security.
- Health checks (`@nestjs/terminus` is absent). No `/health` or `/ready` route.
- `trust proxy` is not enabled, so `request.ip` stored on refresh tokens is the socket address.

### Phase 6 — Redis, caching, BullMQ

**Status: NOT STARTED** at runtime.

Present only as preparation:

- `redisConfig` and Redis keys in the Zod schema and `.env.example`.
- A `redis:8-alpine` service in `docker-compose.yml` with AOF and a healthcheck. Nothing in `src/` connects to it.

Not installed: `ioredis`, `redis`, `@nestjs/cache-manager`, `cache-manager`, `@nestjs/bullmq`, `bullmq`.

### Phase 7 — Email and optional file storage

**Status: NOT STARTED**

The only seam is `AuthNotificationService` (`src/modules/auth/services/auth-notification.service.ts`). Its class comment states that email delivery is wired later. There is no mailer module, no template, no queue, and no S3/local file module.

### Phase 8 — Testing infrastructure and example tests

**Status: COMPLETE** for the current application surface.

Implemented:

- Jest 30 via `node --experimental-vm-modules`, three configs extending `test/jest.base.config.cjs`.
- Unit tests with mocked repositories and services (64 tests, 9 suites).
- One integration suite that boots `ConfigModule` and `DatabaseModule` against PostgreSQL (6 tests).
- One e2e suite that boots `AppModule` through `configureApp` and drives Supertest (12 tests).
- `test/setup/global-setup.ts` refuses to run unless `NODE_ENV=test`, loads env files, requires the database name to end with `_test`, and applies migrations.
- Helpers: `createTestApp`, `truncateAllTables`, `assertTestDatabase`, `buildUserRecord`, `createHttpExecutionContext`.
- Scripts: `test`, `test:watch`, `test:cov`, `test:integration`, `test:e2e`. Integration and e2e already pass `--runInBand`.

Not implemented:

- Coverage thresholds. `collectCoverageFrom` is set for unit tests only. No coverage report is committed. `pnpm test:cov` was not run in this audit.
- CI workflow (no `.github/`).
- Tests for future phases. Adding those is part of each later phase, not a reason to replace this harness.
- The pre-commit hook does not run tests.

The unit/integration/e2e commands all passed in this audit. Details are in section 8.

### Phase 9 — Docker, Compose, production build

**Status: PARTIALLY COMPLETE**

Implemented:

- `docker-compose.yml` named `nestjs-boilerplate` with `postgres:18-alpine` and `redis:8-alpine`. Host ports are bound to `127.0.0.1`.
- Postgres init script for the test database.
- `pnpm build` (`nest build`) succeeds. `start:prod` is `node dist/main`.
- Production migration and seed entrypoints: `db:migrate:prod`, `db:seed:prod`, pointing at `dist/`.

Not implemented:

- No `Dockerfile`, no `.dockerignore`, no app service in Compose.
- No production Compose override, no non-root image, no multi-stage build.
- Redis in Compose has no password. The port is localhost-only. That is a local-dev default, not a production configuration.

`pnpm build` was run and succeeded. `pnpm start:prod` was not started, so this audit did not observe a long-running production process. E2E already boots the same module graph in-process.

### Phase 10 — Final verification, documentation, cleanup

**Status: NOT STARTED**

There is no README, no architecture doc other than this handoff, no OpenAPI document, and no changelog. `package.json` scripts are the operational interface. This file is the handoff for the next agent; it is not a substitute for a project README.

## 3. Authentication Deep Dive

Global route prefix: `/api`. Controller: `AuthController` in `src/modules/auth/auth.controller.ts`, mounted at `auth`.

### Registration

`POST /api/auth/register` → `AuthController.register` → `AuthService.register`.

- Public.
- Body: `RegisterDto` (`name`, `email`, `password`). `name` is trimmed, length 2–100. `email` is normalized to trimmed lowercase. `password` uses `@IsPassword()`: string, max 128, min 8, at least one lowercase, one uppercase, and one number. Symbols are not required.
- `forbidNonWhitelisted` rejects a client-supplied `role`. E2E asserts this. `UsersService.create` defaults `role` to `Role.USER` and `isActive` to `true`.
- `UsersService.create` hashes the password, inserts through `UsersRepository.create`, and maps Postgres unique violation `users_email_unique` to `409` `A user with this email already exists`.
- Then `TokenService.issueTokenPair` creates a new refresh family and returns tokens.
- Response `201`: `AuthResponseDto` `{ user: UserResponseDto, tokens: TokenPairDto }`. `UserResponseDto.fromRecord` copies `id`, `name`, `email`, `role`, `isActive`, `createdAt`, `updatedAt`. It never copies `passwordHash`.
- The user insert and the token insert are not one transaction. A failure while storing the refresh token can leave a user with no session. That path is not covered by a test.

### Login

`POST /api/auth/login` → `AuthService.login`. Public. Body: `LoginDto` (normalized email, non-empty password, max 128). Success `200` with the same `AuthResponseDto` shape.

Order of checks:

1. `UsersService.findByEmail` (email already normalized).
2. Argon2 verify against the stored hash, or against a process-cached dummy hash when the user does not exist (`getDummyPasswordHash`).
3. If the user is missing or the password does not match: `401` `Invalid email or password`.
4. If the user exists, the password matches, and `isActive` is false: `403` `This account has been disabled`.
5. If `PasswordHasherService.needsRehash` is true, `UsersService.updatePassword` replaces the hash.
6. `issueTokenPair` starts a new family.

### JWT access token

`TokenService.issueTokenPair` (`src/modules/auth/services/token.service.ts`).

- Library: `@nestjs/jwt` `JwtService.signAsync`.
- Algorithm: `HS256` (`JWT_ALGORITHM`).
- Secret: `JWT_ACCESS_SECRET` via `authConfig.accessToken.secret`. Minimum 32 characters. Must differ from the refresh secret (Zod `.refine`).
- Lifetime: `JWT_ACCESS_TTL_SECONDS`, default `900`. Returned as `tokens.expiresIn`.
- Claims: `{ sub: userId }` plus `iss` and `aud`. Issuer defaults to `JWT_ISSUER` or `APP_NAME`. Audience defaults to `JWT_AUDIENCE` or `APP_NAME`.
- The access token has no `jti` and is not stored.

Verification is Passport `JwtStrategy` (`src/modules/auth/strategies/jwt.strategy.ts`), strategy name `jwt`:

- Extracts `Authorization: Bearer`.
- Checks signature, expiry, issuer, audience, algorithm `HS256`, using the access secret only.
- `validate` reloads the user with `UsersService.findById`. Missing or inactive users raise `UnauthorizedException`.
- The object attached to `request.user` is `AuthenticatedUser`: `id`, `email`, `name`, `role`. The role comes from the database, not from the token.

A refresh token presented as a bearer access token fails because it is signed with the other secret. E2E covers this.

### JWT refresh token

Signed in the same `issueTokenPair` call.

- Secret: `JWT_REFRESH_SECRET`. TTL: `JWT_REFRESH_TTL_SECONDS`, default `604800` (7 days). Returned as `refreshExpiresIn`.
- Claims: `{ sub: userId, jti: tokenId, fid: familyId }`. `jti` is the `refresh_tokens.id` UUID. `fid` is the family UUID.
- `tokenType` is the literal `Bearer`.

### Refresh token rotation

`POST /api/auth/refresh` → `AuthService.refresh`. Public. Body: `RefreshTokenDto` (`refreshToken` must pass `@IsJWT()`, so opaque strings never reach the service).

1. `TokenService.verifyRefreshToken` checks signature, expiry, issuer, audience, and that `sub`, `jti`, and `fid` are strings. Any failure becomes `401` `Invalid or expired refresh token`.
2. `RefreshTokensRepository.findById(payload.jti)`.
3. Reject when the row is missing, `userId` does not match `sub`, or `tokenMatchesHash` fails.
4. If `revokedAt` is set, `handleRefreshTokenReuse` revokes every still-active row in the family and returns `401`. `AuthService` logs a warning with the user id and family id. It does not log the token.
5. If `expiresAt` is in the past, `401` without family revocation.
6. If the user is missing or inactive, the family is revoked and the response is `401`.
7. Otherwise a new token id is allocated and `DatabaseService.transaction` runs:
   - `revokeIfActive(oldId, nextTokenId)` sets `revokedAt` and `replacedById` only when `revokedAt` is still null. Zero rows means a concurrent rotation; the transaction throws `RefreshTokenReuseError`, the catch block revokes the family, and the client receives `401`.
   - `issueTokenPair` with the same `familyId`, the preallocated `tokenId`, and the transaction executor.

E2E asserts that the old refresh token and the rotated token are both rejected after the old token is presented again.

### Refresh token storage and hashing

Table `refresh_tokens` (`src/database/schema/refresh-tokens.schema.ts`). Repository: `src/modules/auth/repositories/refresh-tokens.repository.ts`.

Stored columns: `id` (client-generated UUID, primary key), `user_id` (FK to `users.id`, `ON DELETE CASCADE`), `family_id`, `token_hash` (`varchar(64)`), `expires_at`, `revoked_at`, `replaced_by_id`, `user_agent` (max 512), `ip_address` (max 45), `created_at`.

Indexes: `user_id`, `family_id`, `expires_at`. There is no unique index on `token_hash`. Lookup is by primary key (`jti`), then the hash is compared.

Hashing (`src/common/security/token-hash.util.ts`): SHA-256 hex of the full JWT via `node:crypto` `createHash`. Comparison uses `timingSafeEqual` on the decoded digests. The raw refresh JWT is not stored. SHA-256 is used because the token is already high-entropy; Argon2 is reserved for passwords. This is intentional.

`replaced_by_id` has no foreign key.

Session metadata comes from the `@Session()` decorator (`src/modules/auth/decorators/session-context.decorator.ts`): `user-agent` header and `request.ip`.

### Logout and revocation

`POST /api/auth/logout` is public. `AuthService.logout`:

- Verifies the refresh JWT.
- If the row exists, the user id matches, and the hash matches, `revokeFamily` sets `revokedAt` on every active row in that family.
- Already-revoked families are a no-op and still return `204` when the JWT itself is valid.
- An invalid or expired JWT returns `401` from `verifyRefreshToken`. Logout is therefore idempotent for a revoked session, and it is not silent for a bad JWT.
- A valid JWT whose hash does not match the row returns `204` and revokes nothing.

`POST /api/auth/logout-all` is not public. `CurrentUser('id')` supplies the user id. `revokeAllForUser` revokes every active refresh token for that user. `204`.

Access tokens are not stored and are not individually revoked. See the limitation above.

There is no cleanup job for expired rows.

### Password hashing

`PasswordHasherService` (`src/common/security/password-hasher.service.ts`), provided by `SecurityModule`.

- Algorithm: Argon2id (`argon2.argon2id`).
- Parameters: `memoryCost: 19456` (19 MiB), `timeCost: 2`, `parallelism: 1`.
- `verify` returns `false` on a malformed hash instead of throwing.
- `needsRehash` uses `argon2.needsRehash` with those parameters. Login rehashes when this is true.

### Forgot password

`POST /api/auth/forgot-password` → `AuthService.forgotPassword`. Public. Body: `ForgotPasswordDto` (normalized email). Always `202`, including unknown emails and inactive users, so the endpoint does not reveal whether the account exists.

For an active user, inside a transaction:

1. `PasswordResetTokensRepository.invalidateForUser` sets `usedAt` on unused rows.
2. A new opaque token is created with `generateOpaqueToken()` (`randomBytes(32).toString('base64url')`).
3. Only `hashToken(token)` is inserted, with `expiresAt = now + PASSWORD_RESET_TTL_SECONDS` (default 3600).

Then `AuthNotificationService.sendPasswordReset(user, token, expiresAt)` runs synchronously after the transaction:

- `development`: `logger.warn` includes the raw token and the user id.
- any other environment: a warning that email is not configured, with the user id and without the token. The user cannot complete reset.

### Reset password

`POST /api/auth/reset-password` → `AuthService.resetPassword`. Public. Body: `ResetPasswordDto` (`token` string, max 256, not validated as a JWT; `password` uses `@IsPassword()`). Success `204`.

One transaction:

1. `PasswordResetTokensRepository.consume` updates a row to `usedAt` only when `token_hash` matches, `used_at` is null, and `expires_at` is still in the future. It returns `userId` or `undefined`.
2. Missing/used/expired → `400` `Invalid or expired password reset token`.
3. `UsersService.updatePassword` writes a new Argon2 hash.
4. `revokeAllForUser` revokes refresh tokens.

The reset token is single-use. E2E covers reuse (`400`), refresh revocation, rejection of the old password, and login with the new password. E2E obtains the token by spying on `AuthNotificationService.sendPasswordReset`, not by reading logs.

### Passport strategies

One strategy: `JwtStrategy` extending `PassportStrategy(Strategy, 'jwt')`. There is no local strategy. Login does not go through Passport; `AuthService.login` checks the password itself.

`JwtModule.register({})` is intentionally empty. `AuthModule` comments that access and refresh tokens use different secrets, so `JwtService` receives the secret on each `signAsync` / `verifyAsync` call.

### Guards

Registered in `AuthModule` providers, in order:

1. `JwtAuthGuard` (`src/modules/auth/guards/jwt-auth.guard.ts`) extends `AuthGuard('jwt')`. If `IS_PUBLIC_KEY` is set on the handler or class, it returns `true`. Otherwise Passport runs. `handleRequest` turns a missing user or any Passport error into `401` `Authentication required`.
2. `RolesGuard`. No `@Roles()` metadata, or an empty list, allows the request. Otherwise `request.user` must exist and `user.role` must be one of the listed roles. Failure is `403` `You do not have permission to perform this action`. Missing user is `401`.
3. `PermissionsGuard`. Same pattern for `@Permissions()`, using `PermissionsService.hasAllPermissions` (every listed permission must be granted). Same `403` message.

Because public routes skip only the JWT guard, a route marked both `@Public()` and `@Roles()` would still be rejected by `RolesGuard`. No route does that today.

### Public routes, current user, decorators

| Decorator                      | File                                                       | Metadata key       | Effect                                                                            |
| ------------------------------ | ---------------------------------------------------------- | ------------------ | --------------------------------------------------------------------------------- |
| `@Public()`                    | `src/common/decorators/public.decorator.ts`                | `auth:isPublic`    | Skips `JwtAuthGuard`                                                              |
| `@Roles(...)`                  | `src/common/decorators/roles.decorator.ts`                 | `auth:roles`       | `RolesGuard` requires one of the roles                                            |
| `@Permissions(...)`            | `src/common/decorators/permissions.decorator.ts`           | `auth:permissions` | `PermissionsGuard` requires all permissions                                       |
| `@CurrentUser(field?)`         | `src/common/decorators/current-user.decorator.ts`          | none               | Reads `request.user`. Throws `401` if absent. Optional field returns one property |
| `@Session()`                   | `src/modules/auth/decorators/session-context.decorator.ts` | none               | `{ userAgent, ipAddress }`                                                        |
| `@IsPassword()`                | `src/common/decorators/is-password.decorator.ts`           | validation         | Password policy above                                                             |
| `@Trim()`, `@NormalizeEmail()` | `src/common/decorators/transform.decorators.ts`            | transform          | String cleanup                                                                    |

`@CurrentUser('id')` is used by `logoutAll` and `me`. `@Roles` and `@Permissions` have no production call sites.

### RBAC and permissions

Roles (`src/common/enums/role.enum.ts`): `ADMIN`, `MANAGER`, `USER`. Stored as Postgres enum `user_role`.

Permissions (`src/common/enums/permission.enum.ts`): `users:read`, `users:create`, `users:update`, `users:delete`.

Grants (`src/modules/authorization/role-permissions.ts`):

- `ADMIN`: every permission.
- `MANAGER`: `users:read`, `users:update`.
- `USER`: none.

`PermissionsService` copies that map into `Map<Role, Set<Permission>>` at construction. It is not loaded from the database. The file comment says to extend this map or replace the service. Preserve the code-based map until there is a concrete need for database grants.

`AuthorizationModule` exports `PermissionsService` and is imported only by `AuthModule`.

### Request lifecycle

For `GET /api/auth/me`:

1. `main.ts` builds `AppModule` and `configureApp` sets the prefix, validation pipe, and shutdown hooks.
2. Global prefix strips nothing; the route is `api/auth/me`.
3. `JwtAuthGuard` sees no `@Public()` and runs `JwtStrategy`.
4. Strategy verifies the bearer access token and loads the user.
5. `RolesGuard` and `PermissionsGuard` see no metadata and return `true`.
6. `@CurrentUser('id')` reads `request.user.id`.
7. `AuthService.getProfile` → `UsersService.getById` → `UserResponseDto`. `404` if the row disappeared between strategy validation and the handler (unlikely; the strategy already required the row).

`POST /api/auth/login` stops at the JWT guard because `@Public()` is set, then the pipe validates `LoginDto`, then `AuthService.login` runs.

### Security controls that are missing or incomplete

Confirmed gaps, not theoretical library bugs:

- Reset tokens are not delivered outside the development log.
- Access tokens survive logout, logout-all, and password reset until expiry or deactivation.
- No rate limit on register, login, refresh, or forgot-password.
- Disabled-account `403` is distinguishable from `401` when the password is correct.
- Development logs contain the raw reset token.
- No CORS or security headers.
- `request.ip` is not proxy-aware.
- Refresh-token and reset-token tables grow without a purge.
- Registration is not transactional with the first refresh-token insert.
- Self-registration is open to anyone who can reach the API. That matches the current public route. Do not change it without an explicit product decision.

Secrets in this design are environment variables only: `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `DATABASE_URL`, `SEED_ADMIN_PASSWORD`, and optional `REDIS_PASSWORD`. Do not copy their values into docs, logs, or commits.

## 4. Database Implementation

### Connection architecture

`createPool` (`src/database/database.factory.ts`) builds a `pg.Pool` from `databaseConfig`:

- `connectionString`: `DATABASE_URL` (Zod requires a `postgres:` or `postgresql:` URL).
- `max`: `DATABASE_POOL_MAX` (default 10).
- `idleTimeoutMillis`: `DATABASE_POOL_IDLE_TIMEOUT_MS` (default 30000).
- `connectionTimeoutMillis`: `DATABASE_CONNECTION_TIMEOUT_MS` (default 5000).
- `statement_timeout`: `DATABASE_STATEMENT_TIMEOUT_MS` (default 30000).
- `ssl`: `false` unless `DATABASE_SSL` is true, then `{ rejectUnauthorized: DATABASE_SSL_REJECT_UNAUTHORIZED }` (default reject unauthorized `true`).

`createDatabase` calls `drizzle({ client: pool, schema, logger? })`. The logger is attached only when `DATABASE_LOGGING=true`, and it logs the query text at debug level.

`DatabaseModule` is not `@Global()`. `AppModule`, `UsersModule`, and `AuthModule` each import it. Nest treats the module as a singleton, so they share one pool.

The application cannot finish startup if `DatabaseService.onModuleInit` cannot run `select 1`.

### Drizzle configuration

`drizzle.config.ts` calls `loadEnvFiles()`, then:

- `dialect: 'postgresql'`
- `schema: './src/database/schema/index.ts'`
- `out: './src/database/migrations'`
- `dbCredentials.url` from `databaseConfig().url`
- `strict: true`, `verbose: true`

`src/database/schema/users.schema.ts` imports `Role` with a relative path (`../../common/enums/role.enum`), not `@common`. Keep that relative import so `drizzle-kit` can load the schema without the Nest/TS path map.

### Providers and module

| Token                | Factory          | Exported |
| -------------------- | ---------------- | -------- |
| `PG_POOL` (`Symbol`) | `createPool`     | no       |
| `DRIZZLE` (`Symbol`) | `createDatabase` | yes      |
| `DatabaseService`    | class            | yes      |

Inject the client with `@InjectDatabase()` → `@Inject(DRIZZLE)`. Repositories take `DbExecutor`, which is `Database | DbTransaction`, and default to the injected client. Pass the transaction object from `DatabaseService.transaction` when a method must join an existing transaction.

### Schema, tables, relationships, indexes

Three tables. Schema barrel: `src/database/schema/index.ts`.

`users`

- `id` uuid PK `defaultRandom()` (`gen_random_uuid()` in SQL).
- `name` varchar(100) not null.
- `email` varchar(255) not null.
- `password_hash` text not null.
- `role` enum `user_role` (`ADMIN`, `MANAGER`, `USER`), default `USER`.
- `is_active` boolean default `true`.
- `created_at`, `updated_at` timestamptz, default `now()`, not null.
- Unique index `users_email_unique` on `email`.
- Index `users_role_idx`, index `users_created_at_idx`.
- Check `users_email_lowercase_chk`: `email = lower(email)`.

`refresh_tokens`: columns and indexes in section 3. FK `user_id` → `users.id` `ON DELETE CASCADE`.

`password_reset_tokens`:

- `id` uuid PK default random.
- `user_id` FK → `users.id` `ON DELETE CASCADE`.
- `token_hash` varchar(64) not null. Unique index `password_reset_tokens_token_hash_unique`.
- `expires_at`, `used_at`, `created_at`.
- Index `password_reset_tokens_user_id_idx`.

No other tables. Permissions are not relational data.

### Migrations

Journal: `src/database/migrations/meta/_journal.json` (dialect postgresql, version 7).

| File                                            | Tag                 | Contents                        |
| ----------------------------------------------- | ------------------- | ------------------------------- |
| `src/database/migrations/0000_create_users.sql` | `0000_create_users` | enum, `users`, check, indexes   |
| `src/database/migrations/0001_auth_tokens.sql`  | `0001_auth_tokens`  | both token tables, FKs, indexes |

Snapshots: `meta/0000_snapshot.json`, `meta/0001_snapshot.json`.

Runner: `src/database/scripts/migrate.ts`. It loads env files, opens a pool, calls `drizzle-orm/node-postgres/migrator` `migrate()` with `migrationsFolder` at `join(__dirname, '..', 'migrations')`, then ends the pool. `pnpm db:migrate` runs it through `tsx`. `pnpm db:migrate:prod` runs `node dist/database/scripts/migrate.js`. The build copies SQL into `dist/database/migrations`, and that copy was present after this audit's build.

Executable: yes. Jest global setup uses the same Drizzle migrator against the test database, and integration plus e2e passed afterward. This audit did not run `pnpm db:migrate` itself.

ESLint and Prettier ignore `src/database/migrations`. Do not hand-edit generated SQL unless you also update the journal and snapshots. Prefer `pnpm db:generate` after schema changes.

### Seeds

`src/database/seeds/seed.ts` is executable via `pnpm db:seed` (`tsx`) and `pnpm db:seed:prod`.

It requires the full application env (because it calls `validateEnv`) plus:

- `SEED_ADMIN_EMAIL` (valid email)
- `SEED_ADMIN_PASSWORD` (min 12 characters)
- `SEED_ADMIN_NAME` (default `Administrator`)

It inserts an admin. When `NODE_ENV` is not `production`, `buildDemoUsers` also inserts `manager@example.com` (`MANAGER`) and `user@example.com` (`USER`) using the same admin password. `seedUsers` hashes with `PasswordHasherService` and uses `onConflictDoNothing` on `users.email`. Existing rows are not updated.

This audit did not run the seed. Do not print `SEED_ADMIN_PASSWORD`.

### Transactions and lifecycle

`DatabaseService.transaction(callback, config?)` delegates to `db.transaction`. Callers:

- `AuthService.refresh` (revoke plus insert).
- `AuthService.forgotPassword` (invalidate plus insert).
- `AuthService.resetPassword` (consume, update password, revoke sessions).
- `seed.ts` (all seed inserts).

`OnModuleInit`: ping. `OnApplicationShutdown`: `pool.end()` unless `pool.ended` is already true. Bootstrap also calls `app.enableShutdownHooks()`.

### Environment variables for connectivity

Required for any process that calls `validateEnv` (the API, migrate, seed, drizzle-kit):

- `DATABASE_URL`
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (not used by SQL, still required)
- `NODE_ENV` is optional (default `development`)

Optional database settings, with defaults in `.env.example`: `DATABASE_POOL_MAX`, `DATABASE_POOL_IDLE_TIMEOUT_MS`, `DATABASE_CONNECTION_TIMEOUT_MS`, `DATABASE_STATEMENT_TIMEOUT_MS`, `DATABASE_SSL`, `DATABASE_SSL_REJECT_UNAUTHORIZED`, `DATABASE_LOGGING`.

Compose defaults, separate from the app schema: `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT`. The app reads `DATABASE_URL`, not those Compose variables.

Test safety: `assertTestDatabase` throws unless the URL path ends with `_test`. `truncateAllTables` truncates `users`, `refresh_tokens`, and `password_reset_tokens`. Integration and e2e depend on this guard. Do not point `NODE_ENV=test` at the development database name.

## 5. Architecture and Code Flow

### Bootstrap

`src/main.ts`:

1. `NestFactory.create(AppModule)`.
2. `configureApp` (`src/app.setup.ts`): `setGlobalPrefix('api')`, global `ValidationPipe`, `enableShutdownHooks`.
3. `app.get(appConfig.KEY)` for host, port, name, env.
4. `app.listen(port, host)`.
5. One `Logger.log` line. The top-level call is `void bootstrap()` so the floating promise is intentional.

E2E uses the same `configureApp`, with Nest's logger disabled.

### AppModule

```ts
imports: [ConfigModule.forRoot(configModuleOptions), DatabaseModule, UsersModule, AuthModule];
```

`configModuleOptions` (`src/config/config.options.ts`): `isGlobal: true`, `cache: true`, `envFilePath: getEnvFilePaths()`, `load: [appConfig, databaseConfig, authConfig, redisConfig]`, `validate: validateEnv`.

No controllers are registered on `AppModule`. The only controller in the project is `AuthController`.

### Module dependencies

```mermaid
flowchart TD
  main["main.ts"] --> setup["configureApp"]
  setup --> app["AppModule"]
  app --> config["ConfigModule global"]
  app --> db["DatabaseModule"]
  app --> users["UsersModule"]
  app --> auth["AuthModule"]
  users --> db
  users --> security["SecurityModule"]
  auth --> db
  auth --> security
  auth --> users
  auth --> authz["AuthorizationModule"]
  auth --> guards["APP_GUARD: JwtAuthGuard, RolesGuard, PermissionsGuard"]
  authCtrl["AuthController"] --> authSvc["AuthService"]
  authSvc --> usersSvc["UsersService"]
  authSvc --> tokens["TokenService"]
  authSvc --> refreshRepo["RefreshTokensRepository"]
  authSvc --> resetRepo["PasswordResetTokensRepository"]
  usersSvc --> usersRepo["UsersRepository"]
  usersRepo --> drizzle["DRIZZLE client"]
  refreshRepo --> drizzle
  resetRepo --> drizzle
  drizzle --> pool["pg.Pool"]
  pool --> pg["PostgreSQL"]
```

### Dependency injection patterns

- Constructor injection for services and repositories.
- `@Inject(authConfig.KEY)` and `@Inject(appConfig.KEY)` for typed config. Config factories also call `validateEnv(process.env)` themselves, so standalone scripts can call `databaseConfig()` without a Nest context. The HTTP app therefore validates env more than once. E2E boot shows that this currently succeeds.
- Custom tokens `PG_POOL` and `DRIZZLE` are symbols, not strings.
- Global guards are `useClass` providers of `APP_GUARD`, not `useExisting`. Each guard is constructed by Nest and can inject `Reflector`, `UsersService` (via the strategy), and `PermissionsService`.
- Repositories are not exported from their modules. `UsersModule` exports `UsersService` only. `AuthorizationModule` exports `PermissionsService` only.

### Controller → service → database

Example, registration:

1. `AuthController.register` passes `RegisterDto` and `SessionContext`.
2. `AuthService.register` calls `UsersService.create`.
3. `UsersService` hashes, then `UsersRepository.create`.
4. `UsersRepository` uses the injected Drizzle client: `insert(users).values(data).returning()`.
5. `AuthService` calls `TokenService.issueTokenPair`.
6. `TokenService` signs both JWTs and `RefreshTokensRepository.create` inserts the hash.

There is no users controller. User persistence is only reachable through `UsersService`, the seed script, and tests.

### Guard and decorator order

Nest runs global guards before the handler, in registration order: authenticate, then roles, then permissions. Parameter decorators (`@Body`, `@CurrentUser`, `@Session`) run after guards, during handler invocation. The validation pipe runs in the pipe phase before the handler. Public routes still pass through `ValidationPipe`.

### Global providers

- `ConfigModule` global.
- Three `APP_GUARD`s from `AuthModule`.
- One `ValidationPipe` instance created in `configureApp`, not as an `APP_PIPE` provider. Tests that call `configureApp` get the same pipe. Tests that compile a testing module without `configureApp` do not.
- No `APP_FILTER`, `APP_INTERCEPTOR`, or `APP_GUARD` outside `AuthModule`.

## 6. Dependency and Configuration Audit

### Dependency inventory

Versions are the installed versions reported by `pnpm list --depth 0` during this audit. Ranges in `package.json` are compatible with these pins (`pnpm-lock.yaml` is the lockfile).

| Dependency                         | Version | Purpose                          | Implementation status                                       |
| ---------------------------------- | ------- | -------------------------------- | ----------------------------------------------------------- |
| `@nestjs/common`                   | 12.6.3  | Nest primitives, `Logger`, pipes | Used                                                        |
| `@nestjs/core`                     | 12.6.3  | Bootstrap, `APP_GUARD`           | Used                                                        |
| `@nestjs/platform-express`         | 12.6.3  | HTTP adapter                     | Used                                                        |
| `@nestjs/config`                   | 12.1.1  | Config module                    | Used                                                        |
| `@nestjs/jwt`                      | 12.0.5  | Sign and verify JWTs             | Used                                                        |
| `@nestjs/passport`                 | 12.0.2  | Passport integration             | Used                                                        |
| `passport`                         | 0.7.0   | Strategy runtime                 | Used                                                        |
| `passport-jwt`                     | 4.0.1   | Bearer JWT strategy              | Used                                                        |
| `argon2`                           | 0.45.2  | Password hashing                 | Used                                                        |
| `class-validator`                  | 0.15.1  | DTO validation                   | Used                                                        |
| `class-transformer`                | 0.5.1   | `@Trim`, `@NormalizeEmail`       | Used                                                        |
| `drizzle-orm`                      | 0.45.4  | Queries, transactions, migrator  | Used                                                        |
| `pg`                               | 8.23.1  | PostgreSQL driver                | Used                                                        |
| `zod`                              | 4.6.7   | Env and seed validation          | Used                                                        |
| `rxjs`                             | 7.8.2   | Nest dependency                  | Pulled in by Nest; app code does not import it              |
| `reflect-metadata`                 | 0.2.2   | Decorator metadata               | Not imported by app source; required by Nest. Do not remove |
| `typescript`                       | 6.0.3   | Compiler                         | Used. `typecheck` and `build` pass                          |
| `@nestjs/cli`                      | 12.0.15 | `nest build` / `nest start`      | Used                                                        |
| `@nestjs/schematics`               | 12.0.17 | Nest schematics collection       | Referenced by `nest-cli.json`                               |
| `@nestjs/testing`                  | 12.6.3  | Test module builder              | Used                                                        |
| `drizzle-kit`                      | 0.31.11 | Generate migrations              | Used by scripts; not run in this audit                      |
| `jest`                             | 30.5.2  | Test runner                      | Used                                                        |
| `ts-jest`                          | 29.4.15 | TS transform                     | Used                                                        |
| `supertest`                        | 7.3.2   | HTTP e2e                         | Used                                                        |
| `@types/supertest`                 | 7.2.1   | Types                            | Used                                                        |
| `@types/jest`                      | 30.0.0  | Types                            | Used                                                        |
| `@types/node`                      | 24.19.4 | Types                            | Used                                                        |
| `@types/express`                   | 5.0.6   | Types                            | Used                                                        |
| `@types/pg`                        | 8.23.1  | Types                            | Used                                                        |
| `@types/passport-jwt`              | 4.0.2   | Types                            | Used                                                        |
| `eslint`                           | 10.16.0 | Lint                             | Used. `pnpm lint` passed                                    |
| `@eslint/js`                       | 10.0.1  | Recommended rules                | Used                                                        |
| `typescript-eslint`                | 8.75.0  | Type-checked rules               | Used                                                        |
| `eslint-config-prettier`           | 10.1.9  | Disables stylistic rules         | Used                                                        |
| `eslint-plugin-simple-import-sort` | 14.0.0  | Import order                     | Used                                                        |
| `globals`                          | 17.15.0 | Node and Jest globals            | Used                                                        |
| `prettier`                         | 3.10.2  | Format                           | Used. `format:check` passed before this document            |
| `husky`                            | 9.1.7   | Git hooks                        | `prepare` installs it                                       |
| `lint-staged`                      | 17.7.0  | Pre-commit format/lint           | Configured                                                  |
| `tsx`                              | 4.23.15 | Run TS scripts                   | Used by migrate and seed scripts                            |
| `source-map-support`               | 0.5.21  | Dev stack traces                 | Installed, not imported                                     |

### Installed but unused

- `source-map-support` has no import in `src/` or `test/`. Leaving it does no harm. Do not add an import unless stack traces in production actually need it.
- `rxjs` is unused in application source and should stay, because Nest depends on it.

### Missing dependencies for the original plan

Install these only in the phase that needs them:

- Phase 4: `@nestjs/swagger` (and its peer UI package if the Nest 12 Swagger package still splits them; check the installed Nest docs at that time).
- Phase 5: a logger such as `nestjs-pino` only if structured logs are required; `@nestjs/terminus`; `helmet`; `@nestjs/throttler`.
- Phase 6: a Redis client (`ioredis` is the usual choice) and, if queues are required, `@nestjs/bullmq` and `bullmq`. Cache: `@nestjs/cache-manager` plus a Redis store only if caching is actually required.
- Phase 7: a mailer. Do not pick one until the phase starts. File storage is optional and has no interface yet.
- Phase 9: Docker itself is external. No npm package is required for a Dockerfile.

### Duplicates and inconsistencies

- No duplicate direct dependencies. One version of each Nest 12 package is installed.
- `engines.node` does not match the Node binary on this machine (`v24.14.1` vs `>=24.15.0` or `^22.22.3`). Scripts still ran.
- `@infrastructure/*` is mapped in `tsconfig.json` and `test/jest.base.config.cjs` and has no directory.
- Redis settings are mandatory in the sense that they have defaults and are always parsed, while Redis is unused.
- JWT secrets are required for database CLI commands.
- `package.json` has no `"type"` field. Combined with `module: nodenext`, emit is CommonJS. Some compiled requires include `.js` and `dist/database/scripts/migrate.js` requires `../database.factory` without an extension. Node resolves that in CommonJS. Do not flip `"type": "module"` without rebuilding and retesting every entrypoint.
- `users.schema.ts` uses a relative import; the rest of `src/` uses aliases. That split is deliberate for drizzle-kit.

No upgrade is recommended. TypeScript 6, Nest 12, Zod 4, Jest 30, and Drizzle 0.45.4 already typecheck, lint, test, and build together.

### Configuration files

- `tsconfig.json` / `tsconfig.build.json`: described in phase 1. `include` of the base config also covers `test/**/*.ts` and `drizzle.config.ts`.
- `nest-cli.json`: tsc builder, deletes `dist`, copies migrations.
- `eslint.config.mjs`: ignores `dist`, `coverage`, `node_modules`, and migrations. Test files turn off `@typescript-eslint/unbound-method`. `no-explicit-any` and `no-floating-promises` are errors. `no-console` is an error; scripts use `Logger`.
- `.prettierrc`: single quotes, trailing commas, print width 100, semicolons, `endOfLine: lf`.
- `.prettierignore`: `dist`, `coverage`, `node_modules`, `pnpm-lock.yaml`, migrations.
- Env: `.env.example` is the committed contract. Real files are gitignored (`.gitignore` ignores `.env` and `.env.*` except `.env.example`).
- Jest: section 8.
- Drizzle: section 4.

## 7. API Inventory

There is one controller and eight routes. No other HTTP routes exist. None of them set `@Roles()` or `@Permissions()`.

Success bodies are the returned objects. There is no wrapper. Error bodies are Nest defaults. Validation failures are `400`.

| Method | Route                       | Controller.method               | Auth                                     | Role / permission | Request DTO         | Success response  | Status                                               |
| ------ | --------------------------- | ------------------------------- | ---------------------------------------- | ----------------- | ------------------- | ----------------- | ---------------------------------------------------- |
| POST   | `/api/auth/register`        | `AuthController.register`       | Public                                   | none              | `RegisterDto`       | `AuthResponseDto` | Implemented. `201`                                   |
| POST   | `/api/auth/login`           | `AuthController.login`          | Public                                   | none              | `LoginDto`          | `AuthResponseDto` | Implemented. `200`                                   |
| POST   | `/api/auth/refresh`         | `AuthController.refresh`        | Public                                   | none              | `RefreshTokenDto`   | `TokenPairDto`    | Implemented. `200`                                   |
| POST   | `/api/auth/logout`          | `AuthController.logout`         | Public; service verifies the refresh JWT | none              | `RefreshTokenDto`   | empty             | Implemented. `204`                                   |
| POST   | `/api/auth/logout-all`      | `AuthController.logoutAll`      | Bearer access token                      | any active user   | none                | empty             | Implemented. `204`                                   |
| POST   | `/api/auth/forgot-password` | `AuthController.forgotPassword` | Public                                   | none              | `ForgotPasswordDto` | empty             | HTTP contract implemented. `202`. Delivery is a stub |
| POST   | `/api/auth/reset-password`  | `AuthController.resetPassword`  | Public                                   | none              | `ResetPasswordDto`  | empty             | Implemented. `204`                                   |
| GET    | `/api/auth/me`              | `AuthController.me`             | Bearer access token                      | any active user   | none                | `UserResponseDto` | Implemented. `200`                                   |

`AuthResponseDto`: `{ user: UserResponseDto, tokens: TokenPairDto }`.

`TokenPairDto`: `accessToken`, `refreshToken`, `tokenType` (`Bearer`), `expiresIn`, `refreshExpiresIn`.

`UserResponseDto`: `id`, `name`, `email`, `role`, `isActive`, `createdAt`, `updatedAt`.

## 8. Testing and Verification

### Framework and layout

- Jest `30.5.2`, `ts-jest`, `testEnvironment: node`.
- Unit config matches `test/unit/**/*.spec.ts`.
- Integration config matches `test/integration/**/*.spec.ts`, `globalSetup`, timeout 30s, `--runInBand` in the npm script.
- E2E config matches `test/e2e/**/*.e2e-spec.ts`, same global setup and timeout.
- `moduleNameMapper` mirrors `tsconfig` paths.
- `clearMocks` and `restoreMocks` are true.

### What the tests do

Unit tests mock collaborators. They do not open PostgreSQL. They cover env validation, password hashing, database error unwrapping, `DatabaseService` init/shutdown/transaction delegation, `UsersService`, `TokenService` (including rejection of an access token used as a refresh token, expiry, and audience), `AuthService` (register, login, dummy hash, disabled user, rehash, rotation, reuse, race, hash mismatch, expiry, logout, forgot-password hash storage, reset), `AuthController` delegation, and the three guards plus `PermissionsService`.

Integration tests use the real pool and assert transactions and SQL constraints.

E2E tests use the real app and the test database. They truncate all three tables in `beforeAll` and `afterAll`. Password reset is observed through a spy on `AuthNotificationService`, so e2e does not depend on log scraping.

### Mocking and database setup

- Unit: plain objects and `jest.fn()` stubs passed to constructors. `createHttpExecutionContext` builds a minimal `ExecutionContext`.
- Integration/e2e: real Postgres. Global setup migrates. `createTestApp` compiles `AppModule`, asserts the configured URL ends with `_test`, and calls `configureApp`.
- No in-memory database and no Testcontainers. PostgreSQL must already be running and `.env.test` must exist.

### Coverage

No coverage artifact is in the repo. Unit `collectCoverageFrom` includes `src/**/*.ts` and excludes `main.ts`, modules, and migrations. There is no `coverageThreshold`. `pnpm test:cov` was not run.

### Commands run in this audit

Working directory: the project root. Node `v24.14.1`, pnpm `12.26.0`.

| Command                    | Result                                                            |
| -------------------------- | ----------------------------------------------------------------- |
| `pnpm typecheck`           | Passed (`tsc --noEmit -p tsconfig.json`, exit 0)                  |
| `pnpm lint`                | Passed (`eslint .`, exit 0)                                       |
| `pnpm format:check`        | Passed before `CLAUDE_HANDOFF.md` was added                       |
| `pnpm test -- --runInBand` | Passed. 9 suites, 64 tests                                        |
| `pnpm test:integration`    | Passed. 1 suite, 6 tests. Migrations applied to the test database |
| `pnpm test:e2e`            | Passed. 1 suite, 12 tests                                         |
| `pnpm build`               | Passed. `dist/` produced, including migration SQL                 |

Not run, and why:

- `pnpm start`, `pnpm start:dev`, `pnpm start:prod`: would bind a port. E2E already booted `AppModule`. Not required to judge the code.
- `pnpm db:migrate`, `pnpm db:seed`, `pnpm db:generate`: they mutate the development database or rewrite migrations. The migrator path is covered by Jest global setup on the test database.
- Docker Compose was not started by this audit. A PostgreSQL instance was already reachable, because the integration and e2e suites passed.

`.env.test` and `.env.development` are present locally and gitignored. Their values were not printed. Key names match `.env.example` plus `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD`.

## 9. Outstanding Work and Technical Debt

No `TODO` or `FIXME` comments exist in the repository. The gaps below come from reading the implementation.

### Confirmed

**CRITICAL**

- None. The audited auth and database paths pass their tests. There is no confirmed data-loss or authentication-bypass defect in the current code.

**HIGH**

- Password reset cannot be completed by a user when `NODE_ENV` is not `development`, because `AuthNotificationService` does not deliver the token. Confirmed in `sendPasswordReset`.
- In development, that same method logs the raw reset token. Confirmed.
- Logout, logout-all, and password reset do not invalidate access tokens. Confirmed: access tokens are not persisted, and `JwtStrategy.validate` only checks the signature and that the user is active. Default access TTL is 900 seconds.
- Auth endpoints have no rate limiting. Confirmed by the absence of any throttler.

**MEDIUM**

- Login returns `403` for a disabled account after a correct password, and `401` otherwise. Account state is distinguishable to someone who knows the password.
- `updated_at` has no database trigger. Drizzle `$onUpdate` covers Drizzle updates only.
- `refresh_tokens.replaced_by_id` has no foreign key.
- User creation and the first refresh-token insert in `register` and `login` are not one transaction.
- `validateEnv` couples JWT secrets to every database CLI entrypoint.
- `request.ip` is stored without `trust proxy`.
- `package.json` `engines.node` does not include the Node version used in this audit (`v24.14.1`).
- No CORS, Helmet, or security headers. Expected to be built in phase 5, and currently a production gap.
- No health endpoint. Process managers cannot probe readiness except by hitting an auth route.
- No CI.

**LOW**

- `source-map-support` is unused.
- `@infrastructure/*` has no directory.
- `@Roles()` and `@Permissions()` have no route using them. The guards still run globally and allow every authenticated route.
- No README.
- Expired token rows are never deleted.
- `logout` returns `401` when the refresh JWT is invalid, and `204` when the JWT is valid but the stored hash does not match.
- Non-production seeds reuse the admin password for the two demo users.
- Open self-registration is the current behavior of `POST /api/auth/register`.

### Potential risks (not observed failing)

- A Docker volume created before `01-create-test-database.sql` existed would not contain `nestjs_boilerplate_test` until someone created it. This audit's test database was usable; how it was created was not determined.
- Idle `pg` client errors are logged and do not crash the process. Under a broken database that might leave the process up while queries fail. Not reproduced.
- `Config` factories re-parse `process.env` after `ConfigModule` validation. Boot succeeds today. A future Zod upgrade that rejects already-coerced values could break startup. Not observed with Zod `4.6.7`.

### Unimplemented roadmap items

Phases 4 (remainder), 5, 6, 7, 9 (application image), and 10. Phase 3 delivery and unused RBAC decorators as described above. Phase 8 harness should be extended, not replaced.

## 10. Exact Continuation Plan for Claude Code

### Where to continue

Continue at **phase 4**. Phases 1 and 2 are complete. Phase 3's authentication behavior is in place and tested. Do not restart phase 3, and do not regenerate the Nest project.

Phase 3 leftovers are real and should be carried, not treated as permission to rewrite auth:

1. Leave `AuthNotificationService` as the delivery seam. Implementing email is phase 7.
2. Leave `@Roles()` and `@Permissions()` unused until a route actually needs them. Do not invent a users admin API in the middle of phase 4 unless the task explicitly asks for it.
3. Do not change access-token revocation semantics while adding Swagger and error formatting. Document the 900-second access-token window if you add API docs.

### Phase 4 requirements, against the current code

Build the missing pieces only:

- A single global exception filter for a consistent error body. Keep `401`, `403`, `404`, `409`, and validation `400` statuses. The e2e suite currently asserts statuses, not error JSON, but clients will depend on whatever you introduce. Cover the filter with unit tests.
- Swagger for the eight existing routes, using the existing DTO classes. Do not document endpoints that do not exist.
- Extend the existing `ValidationPipe` in `configureApp` if a setting is missing. Do not register another global pipe.
- API versioning needs an explicit choice. Today every client and the e2e suite call `/api/...`. Moving those routes to `/api/v1/...` is a breaking change. Prefer keeping the current paths, and if versioning is added, make the current paths keep working. Update `test/e2e/auth.e2e-spec.ts` in the same change as any path change.

Do not wrap success responses in a new envelope (`data`, `meta`, or similar) as a drive-by change. `AuthResponseDto`, `TokenPairDto`, and `UserResponseDto` are the contract the e2e tests assert. An envelope is a breaking change and must update those tests and this document in the same change. If the phase only needs "consistent responses", the current explicit DTOs already are that, and the missing piece is the error filter.

### Later phases

**Phase 5.** Structured logging if required, Helmet, CORS configuration from env, throttling on auth routes, and Terminus health checks that ping `DatabaseService` (and Redis only after phase 6). Preserve `enableShutdownHooks` and the pool shutdown.

**Phase 6.** Add a Redis client using the existing `redisConfig`. Do not invent a second Redis configuration shape. Compose already publishes Redis on localhost. Add BullMQ only if a job is needed; the first real job is likely expired-token cleanup or outgoing email, and email can also stay synchronous until volume requires a queue.

**Phase 7.** Implement `AuthNotificationService.sendPasswordReset` with a real transport. Stop logging the raw token. Keep storing only the hash. Add tests that assert the token is not logged. File storage stays optional until a feature needs it; do not add an unused S3 module.

**Phase 8.** Add tests for each new module in the existing Jest configs. Do not introduce Vitest or a second runner. Keep the `_test` database guard.

**Phase 9.** Add a Dockerfile and an app service. Reuse the Compose Postgres and Redis services. `start:prod` is `node dist/main`. Migrations are `node dist/database/scripts/migrate.js`. Do not assume the image can run `tsx`.

**Phase 10.** Add a README that points at `.env.example` and the pnpm scripts. Update this handoff. Do not delete working modules in the name of cleanup.

### Dependencies to install later

None for the rest of phase 4 except Swagger's Nest package. Phase 5–7 packages are listed in section 6. Install them in the phase that first imports them. Use pnpm. Do not add `npm` or `yarn` lockfiles.

### Files to extend

- `src/app.setup.ts` for pipes, filters, versioning, Swagger setup, and later Helmet/CORS. `main.ts` should stay a thin bootstrap.
- `src/app.module.ts` when a new top-level module appears.
- `src/config/env.validation.ts`, `.env.example`, and a new `registerAs` factory when new env vars are required. Wire the factory in `config.options.ts`.
- `src/modules/auth/services/auth-notification.service.ts` when email arrives. Do not push SMTP details into `AuthService`.
- `src/modules/authorization/role-permissions.ts` when a new permission is added.
- `test/e2e/auth.e2e-spec.ts` when auth HTTP behavior changes.
- `docker-compose.yml` when the app service is added. Do not replace the Postgres service casually; the init script and volume name are already in use.

### Files to not recreate

- `src/modules/auth/**` including `TokenService`, both token repositories, `JwtStrategy`, `JwtAuthGuard`.
- `src/modules/users/**`, `src/modules/authorization/**`.
- `src/database/database.module.ts`, `database.factory.ts`, `database.service.ts`, `schema/**`, existing migrations `0000` and `0001`.
- `src/config/**` validation behavior (empty string handling, distinct JWT secrets, postgres URL check).
- `src/common/security/password-hasher.service.ts` and `token-hash.util.ts`.
- `src/common/decorators/public.decorator.ts`, `current-user.decorator.ts`, `roles.decorator.ts`, `permissions.decorator.ts`.
- Jest configs, `test/setup/global-setup.ts`, `test/utils/database.ts`.
- `eslint.config.mjs`, `.prettierrc`, `tsconfig.json`, `nest-cli.json`.

Add a new migration with `pnpm db:generate` for schema changes. Do not edit `0000` or `0001` in place.

### Architectural decisions to preserve

- pnpm only.
- Strict TypeScript and the existing ESLint rules, including `no-console` and `no-explicit-any`.
- Zod as the env validator. Fail startup on invalid env.
- Drizzle with `node-postgres`, repository classes, and `DbExecutor` so multi-step writes can share a transaction.
- Global guard order: JWT, then roles, then permissions. Opt out with `@Public()`.
- Access and refresh tokens use different secrets and HS256. Refresh tokens are stored only as SHA-256 hashes. Rotation revokes the presented row and reuse revokes the family.
- Passwords use Argon2id with the parameters in `PasswordHasherService`.
- Role and permission grants stay in `ROLE_PERMISSIONS` until a task explicitly moves them to the database.
- The Postgres enum `user_role` and the lowercase email check stay.
- Path aliases are compile-time only. `tsc` rewrites them. Do not add a runtime path loader.
- Relative import of `Role` inside `users.schema.ts`.
- Test databases must use a name ending in `_test`.
- Success responses for the current eight routes stay unwrapped unless a breaking change is intentional and tests are updated together.
- Secrets stay in env vars. Never commit `.env.development` or `.env.test`.

### Breaking changes to avoid

- Renaming or moving `/api/auth/*`.
- Wrapping success bodies.
- Putting `passwordHash` or reset/refresh token hashes into responses. `UserResponseDto.fromRecord` is the allowlist.
- Accepting `role` on `RegisterDto`.
- Signing access and refresh tokens with one secret, or switching the algorithm, without rotating every session.
- Storing raw refresh or reset tokens.
- Weakening `@IsPassword()` or the Argon2 parameters without a migration plan for existing hashes (`needsRehash` depends on those parameters).
- Replacing `ValidationPipe` options `whitelist` and `forbidNonWhitelisted`.
- Pointing tests at a database whose name does not end with `_test`.
- Editing applied migration SQL instead of adding `0002_...`.

### Recommended sequence

1. Read `src/app.setup.ts`, `src/main.ts`, and `test/e2e/auth.e2e-spec.ts`.
2. Add the exception filter and tests. Run `pnpm typecheck`, `pnpm lint`, `pnpm test -- --runInBand`, `pnpm test:e2e`.
3. Add Swagger for the existing routes. Confirm the app still boots via e2e.
4. Decide versioning without moving current paths. If you do change paths, update e2e in that same change.
5. Run `pnpm build`.
6. Update section 2 and section 7 of this file.
7. Only then start phase 5.

## 11. Instructions for the Next AI Agent

- Inspect the existing codebase before making changes.
- Treat the existing implementation as the source of truth.
- Do not recreate existing modules or functionality.
- Do not overwrite working configurations.
- Preserve existing architectural decisions unless a concrete technical issue requires a change.
- Use pnpm consistently.
- Follow existing naming conventions and coding standards.
- Maintain strict TypeScript.
- Do not introduce unnecessary dependencies.
- Complete one implementation phase at a time.
- Run type checking, linting, tests and builds after relevant changes.
- Fix regressions before continuing.
- Do not use placeholder implementations.
- Never expose secrets or credentials.
- Update this handoff document as implementation progresses.

Additional constraints from this audit:

- Continue at phase 4. Do not rebuild authentication.
- `configureApp` is shared by `main.ts` and e2e. Change HTTP behavior there, not only in `main.ts`.
- Do not log reset tokens, JWTs, password hashes, or env values while debugging.
- Do not commit `.env.development`, `.env.test`, or `dist/`.
- After you change a phase's status, edit the matching subsection in section 2 so the next agent does not repeat your work.

## 12. Audit Attestation

1. The project was inspected: every file under `src/`, `test/`, and the root config files listed in section 1. There is no README, Dockerfile, CI workflow, or `src/infrastructure` tree.
2. All 10 roadmap phases were assessed in section 2.
3. Authentication was audited from the controller through token storage, guards, and e2e tests.
4. The Drizzle module, schema, SQL migrations, seed script, and transaction call sites were audited.
5. The endpoint inventory lists the only eight routes that exist.
6. `pnpm typecheck`, `pnpm lint`, `pnpm test -- --runInBand`, `pnpm test:integration`, `pnpm test:e2e`, and `pnpm build` were run and passed. `format:check` passed before this file was added.
7. The next step is phase 4, with the constraints in section 10.
8. No application source file was modified. This handoff file is the only documentation artifact added.

### Snapshot for the next agent

| Area                                                      | State                                       |
| --------------------------------------------------------- | ------------------------------------------- |
| Toolchain, layout, lint, types                            | Complete                                    |
| Config, PostgreSQL, Drizzle, migrations, seeds            | Complete and exercised on the test database |
| Auth HTTP flows and refresh rotation                      | Implemented and e2e-tested                  |
| Password-reset delivery                                   | Stub                                        |
| RBAC machinery                                            | Implemented, not attached to routes         |
| Validation pipe                                           | In place                                    |
| Error filter, Swagger, versioning                         | Not started, except the `/api` prefix       |
| Logging platform, health, Redis, email, app image, README | Not started                                 |
| Next phase                                                | 4                                           |
