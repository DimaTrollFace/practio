# Practio

## Run locally

Postgres runs in Docker. Seed the demo account, then start the web app. That also starts the API.

```sh
npm run db:up
npm run db:seed
npm run start:dev
```

Sign in as `demo@practio.dev` with password `practio`. Running the seed again restores that password.

## Database migrations

TypeORM migrations own the schema; `synchronize` is off everywhere. The API applies pending migrations when it starts, and `npm run db:seed` does too, so a fresh database needs no extra step.

After changing an `*.orm-entity.ts` file:

```sh
npm run db:migration:generate -- apps/api/src/database/migrations/<what-changed>
```

Read the generated SQL, then add the class to `MIGRATIONS` in `apps/api/src/database/migrations/index.ts`. The API ships as one webpack bundle, so migrations are listed there rather than found by a file glob.

| Command                     | What it does                                        |
| --------------------------- | --------------------------------------------------- |
| `npm run db:migrate`        | Apply pending migrations                            |
| `npm run db:migrate:revert` | Undo the last applied migration                     |
| `npm run db:migrate:show`   | List migrations and whether each is applied         |
| `npm run db:migrate:check`  | Fail if the entities and the database schema differ |

The e2e suites drop and recreate their database before each run, so they also prove the migrations build the whole schema from empty.
