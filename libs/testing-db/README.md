# @practio/testing-db

Shared Postgres helpers for tests.

- `databaseNames.test` is `practio_test` (repository specs).
- `databaseNames.e2e` is `practio_e2e` (API e2e and Playwright).
- `ensureDatabase` creates a database and enables `uuid-ossp`. It connects to `practio` only to run `CREATE DATABASE`.
- `seedUser` and `deleteSeededUser` insert and remove an account in the database you pass.

Build with `npx nx build testing-db`. Playwright and the e2e API load the built package.
