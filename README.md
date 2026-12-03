# Practio

[![main](https://github.com/d-nevolnichenko/practio/actions/workflows/main.yml/badge.svg?branch=main)](https://github.com/d-nevolnichenko/practio/actions/workflows/main.yml)
[![License: MIT](https://img.shields.io/github/license/d-nevolnichenko/practio)](LICENSE)
[![Last commit](https://img.shields.io/github/last-commit/d-nevolnichenko/practio)](https://github.com/d-nevolnichenko/practio/commits)
![Node.js 24](https://img.shields.io/badge/Node.js-24-5FA04E?logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?logo=nestjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Nx](https://img.shields.io/badge/Nx-24-143055?logo=nx&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

> **This is a code showcase.** Practio is a portfolio project that shows how I design, structure, test and ship a full-stack TypeScript application. It isn't a commercial product, and no real clinic or patient data is involved. If you're here to review the code, start with [Where to look](#where-to-look).

Practio is a web app for running a small clinic. Staff book and move appointments on a drag-and-drop calendar, keep patient records, manage employees and their weekly working hours, and see how the clinic is doing on a reporting dashboard. Access is role-based (admin, doctor, nurse, receptionist) with configurable permissions, and users can reset a forgotten password by email.

**Live demo: [5.22.222.7.sslip.io](https://5.22.222.7.sslip.io)**. Sign in as `demo@practio.dev` with the password `practio` (admin), or with any of the [demo accounts](#demo-accounts) to see what the other roles can do. The demo data resets every night, so feel free to change anything.

![Practio dashboard](docs/images/dashboard.png)

## Contents

- [Where to look](#where-to-look)
- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Repository layout](#repository-layout)
- [AI-assisted development](#ai-assisted-development)
- [Prerequisites](#prerequisites)
- [Run locally](#run-locally)
- [Local services](#local-services)
- [Demo accounts](#demo-accounts)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [Tests](#tests)
- [Database migrations](#database-migrations)
- [Deploy](#deploy)
- [Troubleshooting](#troubleshooting)
- [License](#license)

## Where to look

A short tour for code review:

| Topic                    | Start here                                                                                                                                | What it shows                                                                    |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Hexagonal API module     | [`apps/api/src/modules/appointments`](apps/api/src/modules/appointments)                                                                  | Domain, use cases, ports and adapters, with fakes for unit tests                 |
| Concurrency              | [`postgres-appointment-booking-lock.ts`](apps/api/src/modules/appointments/adapters/out/persistence/postgres-appointment-booking-lock.ts) | Postgres advisory locks that keep two simultaneous bookings from overlapping     |
| Feature-based web app    | [`apps/web/src`](apps/web/src)                                                                                                            | `app → pages → features → entities → shared`, with boundaries enforced by lint   |
| Auth on the client       | [`apps/web/src/shared/api`](apps/web/src/shared/api)                                                                                      | RTK Query setup, access token refresh and session expiry                         |
| Code shared across apps  | [`libs/permissions`](libs/permissions/src)                                                                                                | One definition of roles and permissions for both web and API                     |
| Tests                    | [`apps/api-e2e`](apps/api-e2e), [`apps/web-e2e`](apps/web-e2e)                                                                            | API and browser end-to-end tests, next to the unit specs beside the source files |
| CI/CD                    | [`.github/workflows/main.yml`](.github/workflows/main.yml), [`docs/deploy.md`](docs/deploy.md)                                            | Checks, Docker images and automatic deployment                                   |
| Working with an AI agent | [AI-assisted development](#ai-assisted-development)                                                                                       | Written guidance, lint-enforced rules and human review                           |

## Features

- **Appointment calendar.** A week view with one column per employee. Drag an appointment to move it, drag its edge to resize it, and filter by employee or patient. Appointments follow the clinic's rules and the employees' working hours.
- **Appointment statuses.** Scheduled, confirmed, arrived, completed, cancelled and no-show.
- **Patients.** Searchable, paginated records with contact details, date of birth and gender.
- **Employees and schedules.** Staff accounts with roles, plus each employee's weekly working hours.
- **Reporting dashboard.** Appointments, completed visits, no-show and cancellation rates, new patients and utilization, compared with the previous period, plus a chart of appointments per day by status.
- **Roles and permissions.** Admin, doctor, nurse and receptionist roles, with a permissions page that controls what each role can see and change.
- **Clinic settings.** General clinic settings and the list of genders patients pick from.
- **Accounts.** Sign in with JWT cookies, edit your own profile, change your password, and reset a forgotten password by email.

## Screenshots

| Calendar                                          | Patients                                   |
| ------------------------------------------------- | ------------------------------------------ |
| ![Appointment calendar](docs/images/calendar.png) | ![Patients list](docs/images/patients.png) |

## Tech stack

| Area     | Tools                                                                                                                 |
| -------- | --------------------------------------------------------------------------------------------------------------------- |
| Monorepo | [Nx](https://nx.dev) 24, npm workspaces, TypeScript                                                                   |
| Web      | React 19, Vite, MUI, Redux Toolkit + RTK Query, React Router, react-hook-form + yup, TanStack Table, dnd-kit, i18next |
| API      | NestJS, TypeORM, PostgreSQL 17, Swagger (OpenAPI), JWT auth in cookies, Nodemailer                                    |
| Tests    | Vitest, Testing Library, Playwright                                                                                   |
| Infra    | Docker Compose (Postgres, pgAdmin, Mailpit locally; Caddy in production)                                              |

## Repository layout

```
apps/
  web/          React single-page app (app → pages → features → entities → shared)
  api/          NestJS API (hexagonal modules under src/modules)
  api-e2e/      API end-to-end tests (Vitest)
  web-e2e/      Browser end-to-end tests (Playwright)
libs/
  appointments/ Appointment statuses and helpers shared by web and API
  dates/        Date helpers
  permissions/  Roles and permission definitions
  types/        Shared types
  utils/        Small shared utilities
  testing-db/   Postgres helpers for tests
docker/         Dockerfile, Caddy and pgAdmin config
docs/           Deployment guide
scripts/deploy/ Deploy steps the CI workflow runs (see docs/deploy.md)
```

## AI-assisted development

Practio is built with [Claude Code](https://claude.com/claude-code). The architecture, data model, domain rules and feature scope are my decisions, and I'm accountable for every line that ships. I review every diff before it's committed, and AI-written code goes through the same checks as code I write by hand. Commits written with an agent carry a `Co-Authored-By` trailer.

Agent guidance lives in the repository, not in prompts, and tooling enforces the rules that matter most:

- **Written down.** [`hexagonal-architecture`](.agents/skills/hexagonal-architecture/SKILL.md) (API) and [`react-feature-architecture`](.agents/skills/react-feature-architecture/SKILL.md) (web) define where code lives and which way dependencies point. [`AGENTS.md`](AGENTS.md) covers project conventions: transactions, migrations, locking for check-then-write, and code style.
- **Enforced by lint.** `eslint-plugin-boundaries` blocks imports across web layers, and an API lint rule keeps persistence adapters inside the shared transaction.
- **Verified automatically.** A pre-push hook runs lint, typecheck and unit tests on the projects a change affects. CI on `main` also runs formatting, API e2e and Playwright tests, and fails if the migrations don't match the entities. This is a solo project, so `main` is the gate. There are no pull request checks.
- **Kept by hand.** I read every generated migration's SQL before adding it.

Where the guidance lives:

| Path              | Purpose                                                                           |
| ----------------- | --------------------------------------------------------------------------------- |
| `AGENTS.md`       | Project conventions, read by any agent that supports the `AGENTS.md` convention   |
| `.agents/skills/` | Skills; Claude Code loads them through `.claude/skills`, a symlink to this folder |
| `.cursor/rules/`  | Cursor-specific rules                                                             |

## Prerequisites

- **Node.js 24** (the version the Docker images use)
- **npm 11** (comes with Node 24; see `packageManager` in `package.json`)
- **Docker** with Compose v2 (`docker compose`)
- **Git**

These ports must be free: `4200` (web), `3000` (API), `5432` (Postgres), `5050` (pgAdmin), `1025` and `8025` (Mailpit).

## Run locally

1. **Clone the repository**

   ```sh
   git clone https://github.com/d-nevolnichenko/practio.git
   cd practio
   ```

2. **Install dependencies**

   ```sh
   npm install
   ```

3. **Create your `.env`**

   ```sh
   cp .env.example .env
   ```

   The defaults match the Docker services below. The API won't start without `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`; any string works locally.

4. **Start Postgres, pgAdmin and Mailpit**

   ```sh
   npm run dev:up
   ```

5. **Load the demo clinic**

   ```sh
   npm run db:seed
   ```

   This applies the migrations first, so a fresh database needs no extra step.

6. **Start the app**

   ```sh
   npm run dev:start
   ```

   This starts the web app on port 4200 and the API on port 3000.

7. **Open http://localhost:4200** and log in with one of the [demo accounts](#demo-accounts), for example `demo@practio.dev` / `practio`.

To stop the Docker services, run `npm run dev:down`. Your data stays in a Docker volume.

## Local services

| Service    | URL                            | Notes                                               |
| ---------- | ------------------------------ | --------------------------------------------------- |
| Web app    | http://localhost:4200          | Vite dev server; proxies `/api` to the API          |
| API        | http://localhost:3000/api      |                                                     |
| Swagger UI | http://localhost:3000/api/docs | Interactive API docs (not served in production)     |
| pgAdmin    | http://localhost:5050          | No login; the Practio server is already registered  |
| Mailpit    | http://localhost:8025          | Catches outgoing mail, such as password reset links |
| Postgres   | `localhost:5432`               | Database, user and password are all `practio`       |

## Demo accounts

Every demo account uses the password `practio`. They work on the [live demo](https://5.22.222.7.sslip.io) and on a local run after `npm run db:seed`:

| Email                        | Role         |
| ---------------------------- | ------------ |
| `demo@practio.dev`           | Admin        |
| `doctor@practio.dev`         | Doctor       |
| `sarah.mitchell@practio.dev` | Doctor       |
| `nurse@practio.dev`          | Nurse        |
| `grace.turner@practio.dev`   | Nurse        |
| `reception@practio.dev`      | Receptionist |

The seed fills the calendar and the dashboard. It creates about 300 patients who signed up over the past year, weekly working hours for the doctors and nurses, and about 2,000 appointments, from 12 weeks before today to 3 weeks after. The data is the same on every run, with the dates placed around the day you run it. Running the seed again moves them to the new day and restores the passwords. It replaces the demo employees' hours and appointments and leaves everyone else's alone.

## Environment variables

The API reads `apps/api/.env` and then `.env` at the root, and checks every value at startup. `apps/api/src/shared/config/environment.ts` lists every variable with its default.

| Variable                                                              | Purpose                                                                           |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`             | Postgres connection                                                               |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`                             | **Required.** Secrets for signing tokens; at least 32 characters in production    |
| `WEB_ORIGIN`                                                          | Web app URL, used to build password reset links                                   |
| `PASSWORD_RESET_TTL_SECONDS`                                          | How long a reset link stays valid                                                 |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` | Outgoing mail. Leave `SMTP_HOST` empty to log reset links instead of sending them |
| `MAIL_FROM`                                                           | Sender address for outgoing mail                                                  |

## Scripts

Run these from the repository root.

| Command                                | What it does                                                                         |
| -------------------------------------- | ------------------------------------------------------------------------------------ |
| `npm run dev:up`                       | Start Postgres, pgAdmin and Mailpit in Docker                                        |
| `npm run dev:down`                     | Stop them                                                                            |
| `npm run dev:logs`                     | Follow their logs                                                                    |
| `npm run dev:start`                    | Start the web app and the API                                                        |
| `npm run prod:local:up`                | Run the production Docker stack locally on https://localhost (see [Deploy](#deploy)) |
| `npm run db:seed`                      | Apply migrations and load the demo data                                              |
| `npm run check`                        | Check formatting, then lint, typecheck and build every project (what CI runs)        |
| `npm run test:unit` (or `npm test`)    | Run all unit tests                                                                   |
| `npm run test:unit:web`                | Run the web app's unit tests                                                         |
| `npm run test:e2e:api`                 | Run the API end-to-end tests                                                         |
| `npm run test:e2e:web`                 | Run the Playwright end-to-end tests                                                  |
| `npx nx lint <project>`                | Lint one project, such as `@practio/web` or `@practio/api`                           |
| `npx nx graph`                         | Open the project dependency graph                                                    |
| `npm run generate-api -w @practio/web` | Regenerate the web API client from Swagger (the API must be running)                 |

## Tests

- **Unit tests** run with Vitest. Repository specs use their own `practio_test` database, so start Postgres with `npm run dev:up` first.
- **End-to-end tests** need Postgres running too. They drop and recreate a separate `practio_e2e` database on each run, so your demo data isn't touched.
- Before the first Playwright run, install the browsers:

  ```sh
  npx playwright install
  ```

### Git hooks and CI

- **Before every push** (any branch), a [Husky](https://typicode.github.io/husky/) `pre-push` hook runs `npm run check:affected`: lint, typecheck and unit tests for the projects changed since `main`. `npm install` sets it up. Start Postgres first (`npm run dev:up`), and use `git push --no-verify` only in an emergency.
- **On `main`**, GitHub Actions ([`.github/workflows/main.yml`](.github/workflows/main.yml)) runs `npm run check`, `npm run test:unit`, the migration check, `npm run test:e2e:api` and `npm run test:e2e:web`: the same scripts you can run locally. If everything passes, it builds the Docker images, pushes them to GitHub Container Registry tagged with the commit SHA, and deploys that exact version to the production server. Pushes to other branches don't start CI.

## Database migrations

TypeORM migrations own the schema; `synchronize` is off everywhere. The API applies pending migrations when it starts, and `npm run db:seed` does too, so a fresh database needs no extra step.

After changing an `*.orm-entity.ts` file:

```sh
npm run db:migrate:generate -- apps/api/src/database/migrations/<what-changed>
```

Read the generated SQL, then add the class to `MIGRATIONS` in `apps/api/src/database/migrations/index.ts`. The API ships as one webpack bundle, so migrations are listed there rather than found by a file glob.

| Command                     | What it does                                        |
| --------------------------- | --------------------------------------------------- |
| `npm run db:migrate`        | Apply pending migrations                            |
| `npm run db:migrate:revert` | Undo the last applied migration                     |
| `npm run db:migrate:show`   | List migrations and whether each is applied         |
| `npm run db:migrate:check`  | Fail if the entities and the database schema differ |

The e2e suites drop and recreate their database before each run, so they also prove the migrations build the whole schema from empty.

## Deploy

Production runs with Docker Compose on one server: Caddy for HTTPS and the web app, plus the API and Postgres. CI builds the images and pushes them to GHCR (`ghcr.io/d-nevolnichenko/practio-{api,web,tools}`); the server only pulls and starts them, so a 1 GB VM is enough. The production settings live in the `production` environment on GitHub (secrets and variables); each deploy copies just the compose file and a generated `.env.prod` to the server. Every push to `main` that passes CI deploys automatically, and a rollback is one tag change. See [docs/deploy.md](docs/deploy.md) for the server setup and the one-time GitHub configuration.

### Run the production stack locally

To check the real production build (the same Docker images, with Caddy, the API and Postgres) before it ships:

```sh
npm run prod:local:up     # build the images and start them
npm run prod:local:seed   # optional: load the demo clinic
```

Open https://localhost. Caddy uses its own local certificate, so the browser warns once; accept it to continue. Settings come from `docker/local-prod.env`, which holds local-only values. The stack runs as its own Docker project (`practio-local`), apart from the dev services. Ports 80 and 443 must be free.

`npm run prod:local:logs` follows the logs (password reset links are printed there), and `npm run prod:local:down` stops the stack.

## Troubleshooting

- **`Invalid environment variables` when the API starts.** `.env` is missing or a value is wrong. Run `cp .env.example .env` and check the variable named in the error.
- **Port 5432 is already in use.** A local Postgres is probably running. Stop it, or change the host port in `docker-compose.dev.yml` and `DB_PORT` in `.env` to match.
- **Password reset email never arrives.** Open Mailpit at http://localhost:8025. If `SMTP_HOST` is empty, the link is in the API log.
- **Start over with an empty database.**

  ```sh
  docker compose -f docker-compose.dev.yml down -v
  npm run dev:up
  npm run db:seed
  ```

## License

[MIT](LICENSE)
