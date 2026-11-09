---
name: Password reset endpoints
overview: "Add two public auth endpoints in ten small steps. Each step is one change and ends with the tests for that change before the next step starts."
todos:
  - id: hasher-hash
    content: "Step 1: PasswordHasher.hash and its unit test"
    status: pending
  - id: revoke-sessions
    content: "Step 2: revokeAllForUser and its repository test"
    status: pending
  - id: reset-token-store
    content: "Step 3: password_reset_tokens table, repository, and repository test"
    status: pending
  - id: password-writer
    content: "Step 4: updatePasswordHash, UserPasswordWriter port, and service test"
    status: pending
  - id: reset-notifier
    content: "Step 5: logging reset notifier, WEB_ORIGIN, and notifier test"
    status: pending
  - id: forgot-use-case
    content: "Step 6: RequestPasswordResetUseCase and its unit tests"
    status: pending
  - id: forgot-http
    content: "Step 7: POST /auth/forgot-password, then controller, DTO, and e2e tests"
    status: pending
  - id: reset-errors
    content: "Step 8: reset domain errors mapped to 400, and filter tests"
    status: pending
  - id: reset-use-case
    content: "Step 9: ResetPasswordUseCase and its unit tests"
    status: pending
  - id: reset-http
    content: "Step 10: POST /auth/reset-password, then controller, DTO, and e2e tests"
    status: pending
isProject: false
---

# Password reset endpoints

API only. No frontend page. Delivery is a mail port whose first adapter logs the link. Real SMTP is later and is not one of these steps.

The API already hashes refresh tokens with SHA-256 ([sha256-token-digest.ts](apps/api/src/modules/auth/adapters/out/security/sha256-token-digest.ts)), compares passwords with bcrypt ([bcrypt-password-hasher.ts](apps/api/src/modules/auth/adapters/out/security/bcrypt-password-hasher.ts)), and creates tables through TypeORM `synchronize` ([database.module.ts](apps/api/src/shared/database/database.module.ts)). There is no migrations folder. A new entity is enough.

```mermaid
sequenceDiagram
  participant Client
  participant Api
  participant Db
  participant Log
  Client->>Api: POST /api/auth/forgot-password
  Api->>Db: replace hashed token for that user
  Api->>Log: log reset URL with raw token
  Api-->>Client: 202 same body for every email
  Client->>Api: POST /api/auth/reset-password
  Api->>Db: check token, save new hash, delete sessions, delete token
  Api-->>Client: 204
```

## Behavior

`POST /api/auth/forgot-password` with `{ email }`.

- Normalize email the same way as login ([login.request.dto.ts](apps/api/src/modules/auth/adapters/in/http/dto/login.request.dto.ts)).
- Always respond `202` with `{ "message": "If an account exists, we sent a reset link." }`. A missing account does not save a token and does not log a link.
- For an existing account, create 32 random bytes as a base64url token. Store only `sha256` of it. One row per user: a new request replaces the previous token. Lifetime is 30 minutes.
- The use case passes the raw token to a `PasswordResetNotifier` port. `LoggingPasswordResetNotifier` logs `${WEB_ORIGIN}/reset-password?token=...`. It does not send email.

`POST /api/auth/reset-password` with `{ token, password }`.

- `204` on success. No access token and no refresh cookie.
- Unknown, expired, or already-used token: `400` with `Invalid or expired reset token.`
- Password shorter than 8 characters: `400` from the existing validation pipe.
- Password equal to the current one: bcrypt `compare` against the stored hash, then `400` with `Choose a different password.`
- On success, in this order: save the new bcrypt hash (cost 10), delete every `refresh_sessions` row for that user, delete the reset token. Deleting the token last lets a retry finish session revocation if the first attempt stops after the password write.
- Logout today deletes one refresh family ([typeorm-refresh-session.repository.ts](apps/api/src/modules/auth/adapters/out/persistence/typeorm-refresh-session.repository.ts)). Reset needs `revokeAllForUser(userId)`, which deletes every session for that user.

Rate limits stay separate from login. Add `reset-email` (5 per 15 minutes) and `reset-ip` (20 per 15 minutes) in [app.module.ts](apps/api/src/app/app.module.ts). Forgot-password uses both. Reset-password uses `reset-ip` only. Skip the `login-email` and `login-ip` throttlers on both routes.

Ten steps. A step is done only after its tests pass. Do not start the next step before that.

## Step 1 — hash a password

Add `hash(password)` to [password-hasher.ts](apps/api/src/modules/auth/application/ports/out/password-hasher.ts) and `BcryptPasswordHasher`. Cost stays 10.

Test: extend [bcrypt-password-hasher.spec.ts](apps/api/src/modules/auth/adapters/out/security/bcrypt-password-hasher.spec.ts). `compare` accepts the hashed password and rejects a different one.

## Step 2 — revoke every session for a user

Add `revokeAllForUser(userId)` to the refresh-session port and [typeorm-refresh-session.repository.ts](apps/api/src/modules/auth/adapters/out/persistence/typeorm-refresh-session.repository.ts). It deletes every `refresh_sessions` row for that user. Logout still deletes one family only.

Test: extend [typeorm-refresh-session.repository.spec.ts](apps/api/src/modules/auth/adapters/out/persistence/typeorm-refresh-session.repository.spec.ts). That user's sessions are gone. Another user's sessions stay.

## Step 3 — store the reset token

New entity `password_reset_tokens`: `id`, `user_id` (unique), `token_hash` (unique, length 64), `expires_at`, `created_at`. Register it with `TypeOrmModule.forFeature` in [auth.module.ts](apps/api/src/modules/auth/auth.module.ts).

Port `PasswordResetTokenRepository`: `replace(userId, tokenHash, expiresAt)`, `findByTokenHash`, `deleteById`. `replace` leaves one row per user.

Test: a new repository spec next to the refresh-session spec, on the same `practio_test` database. `replace` keeps one row, `findByTokenHash` returns it, `deleteById` removes it.

## Step 4 — write a new password hash

Add `UsersService.updatePasswordHash(id, passwordHash)` in [users.service.ts](apps/api/src/modules/users/users.service.ts). Auth reaches it through a `UserPasswordWriter` port and an adapter next to [users-module-user-lookup.ts](apps/api/src/modules/auth/adapters/out/users/users-module-user-lookup.ts). Use cases must not import `UsersService`.

Test: against `practio_test`, `updatePasswordHash` changes that user's `password_hash` and leaves the email alone.

## Step 5 — log the reset link

`PasswordResetNotifier` port and `LoggingPasswordResetNotifier`. It logs `${WEB_ORIGIN}/reset-password?token=` plus the raw token. It does not send email.

Add `WEB_ORIGIN` to [.env.example](.env.example). The adapter reads it through `ConfigService`. Default `http://localhost:4200` when the variable is missing.

Test: the logged line is that URL. No database and no HTTP.

## Step 6 — request a reset

`RequestPasswordResetUseCase`. Look up the user. When found, create 32 random bytes as a base64url token, store `sha256` of it through `replace`, then `notifier.notify(email, rawToken)`. A missing user saves nothing and does not notify.

Add `PASSWORD_RESET_TTL_SECONDS=1800` to [.env.example](.env.example). The module passes the TTL in as a number. The use case does not read `process.env`.

Test: a use-case spec with in-memory fakes, same style as [login.use-case.spec.ts](apps/api/src/modules/auth/application/use-cases/login.use-case.spec.ts). Unknown email saves nothing and does not notify. A known email stores the digest of the raw token given to the notifier, with the configured expiry, and a second request replaces the row.

## Step 7 — forgot-password endpoint

DTO, `POST auth/forgot-password` on [auth.controller.ts](apps/api/src/modules/auth/adapters/in/http/auth.controller.ts), Swagger, and wiring in `AuthModule`. Normalize email the same way as login. Always return `202` and `{ "message": "If an account exists, we sent a reset link." }`.

Add `reset-email` (5 per 15 minutes) and `reset-ip` (20 per 15 minutes) in [app.module.ts](apps/api/src/app/app.module.ts). This route uses both and skips `login-email` and `login-ip`.

Tests:

- Controller spec: `202` and that message.
- DTO spec: email is normalized, a non-email is rejected.
- HTTP e2e in [apps/api-e2e](apps/api-e2e/src/api/auth.spec.ts): the same `202` body for a known and an unknown email. The e2e process cannot see the log line. Assert through the database: the known user has one `password_reset_tokens` row, and the unknown email has none.

## Step 8 — reset errors

Domain errors `InvalidPasswordResetTokenError` (`Invalid or expired reset token.`) and `PasswordUnchangedError` (`Choose a different password.`). Extend [auth-exception.filter.ts](apps/api/src/modules/auth/adapters/in/http/auth-exception.filter.ts) so these are `400`. Leave the current auth errors on `401`.

Test: extend [auth-exception.filter.spec.ts](apps/api/src/modules/auth/adapters/in/http/auth-exception.filter.spec.ts) for both `400` responses.

## Step 9 — reset the password

`ResetPasswordUseCase`. Hash the presented token, load the row, reject a missing or expired row, load the user, reject the same password via `compare`, then `hash`, `updatePasswordHash`, `revokeAllForUser`, and `deleteById`, in that order. Do not issue tokens.

Test: a use-case spec. Invalid, expired, and already-deleted tokens write nothing. The same password writes nothing. Success updates the hash, revokes sessions, and deletes the token.

## Step 10 — reset-password endpoint

DTO (`token` non-empty string, `password` minimum 8 characters), `POST auth/reset-password` returning `204`, Swagger, and wiring. This route uses `reset-ip` only and skips the login throttlers.

Tests:

- Controller spec: `204` and an empty body.
- DTO spec: a password shorter than 8 characters is rejected.
- HTTP e2e: seed the reset row the same way [seed-user.ts](apps/api-e2e/src/support/seed-user.ts) seeds users, inserting `sha256(rawToken)`, then post that raw token. A garbage token returns `400`. The current password returns `400` and the old password still logs in. Success returns `204`, the new password logs in, the old password does not, and an existing refresh cookie no longer refreshes.
