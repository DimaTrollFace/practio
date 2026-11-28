# Practio

## Run locally

Postgres runs in Docker. Seed the demo clinic, then start the web app. That also starts the API.

```sh
npm run dev:up
npm run db:seed
npm run dev:start
```

Every demo account uses the password `practio`:

| Email                        | Role         |
| ---------------------------- | ------------ |
| `demo@practio.dev`           | Admin        |
| `doctor@practio.dev`         | Doctor       |
| `sarah.mitchell@practio.dev` | Doctor       |
| `nurse@practio.dev`          | Nurse        |
| `grace.turner@practio.dev`   | Nurse        |
| `reception@practio.dev`      | Receptionist |

The seed fills the calendar and the dashboard. It creates about 300 patients who signed up over the past year, weekly working hours for the doctors and nurses, and about 2,000 appointments, from 12 weeks before today to 3 weeks after. The data is the same on every run, with the dates placed around the day you run it. Running the seed again moves them to the new day and restores the passwords. It replaces the demo employees' hours and appointments and leaves everyone else's alone.

## Deploy

Production runs with Docker Compose on one server: Caddy for HTTPS and the web app, the API and Postgres. See [docs/deploy.md](docs/deploy.md).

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
