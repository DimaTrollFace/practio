## TanStack Table

When changing TanStack Table code in `apps/web`, read the matching skill before editing. The files ship with the installed packages and update with them. Read one entry point, then follow only the references it links for the task.

- React setup and rendering: `node_modules/@tanstack/react-table/skills/getting-started/SKILL.md`
- React state: `node_modules/@tanstack/react-table/skills/table-state/SKILL.md`
- React v8 to v9: `node_modules/@tanstack/react-table/skills/migrate-v8-to-v9/SKILL.md`
- Core architecture: `node_modules/@tanstack/table-core/skills/core/SKILL.md`
- Features (sorting, filtering, pagination, selection, layout): `node_modules/@tanstack/table-core/skills/table-features/SKILL.md`
- State ownership: `node_modules/@tanstack/table-core/skills/table-state/SKILL.md`
- Custom features: `node_modules/@tanstack/table-core/skills/custom-features/SKILL.md`
- Shared v8 to v9: `node_modules/@tanstack/table-core/skills/migrate-v8-to-v9/SKILL.md`

<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

# General Guidelines for working with Nx

- For navigating/exploring the workspace, invoke the `nx-workspace` skill first - it has patterns for querying projects, targets, and dependencies
- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- Prefix nx commands with the workspace's package manager (e.g., `pnpm nx build`, `npm exec nx test`) - avoids using globally installed CLI
- You have access to the Nx MCP server and its tools, use them to help the user
- For Nx plugin best practices, check `node_modules/@nx/<plugin>/PLUGIN.md`. Not all plugins have this file - proceed without it if unavailable.
- NEVER guess CLI flags - always check nx_docs or `--help` first when unsure

## Scaffolding & Generators

- For scaffolding tasks (creating apps, libs, project structure, setup), ALWAYS invoke the `nx-generate` skill FIRST before exploring or calling MCP tools

## When to use nx_docs

- USE for: advanced config options, unfamiliar flags, migration guides, plugin configuration, edge cases
- DON'T USE for: basic generator syntax (`nx g @nx/react:app`), standard commands, things you already know
- The `nx-generate` skill handles generator discovery internally - don't call nx_docs just to look up generator syntax

<!-- nx configuration end-->

# Code style (all apps and libs)

Write code that reads plainly. No compact "shortcuts":

- Name a condition before you use it: `const isToday = …`, then `if (isToday)`, `clsx(isToday && styles.today)` or `return isToday`. Do not write a condition with several parts inline in JSX, `clsx`, props or `return`.
- Do not add a comparison or operator to a call's result inline (`(await find(id)) !== null`, `(result.affected ?? 0) > 0`). Assign the result to a const, then test it. Never `await` inside a condition.
- No curried calls (`useX()(arg)`): assign the result first.
- No nested ternaries (lint enforces this), and no ternary inside a longer expression (`(a ? b : c).method()`, a template literal, a JSX prop). Compute a named const.
- A guard clause (`if (…) return …;`, `throw`, `continue`, `break`) may stay on one line. Any other `if` body (an assignment, a call, a state update) goes in braces.
- `{flag && <X />}` is fine when `flag` is a single name. Otherwise name the condition first.
- Prefer early returns: handle the edge case first (`if (!x) return …;`, `continue` in a loop) and keep the main path unindented. No `else` after a branch that returns, no `let` that an `if / else` fills in, no `if` that wraps the whole rest of a function.
- Build return objects from named consts, not from expressions written inline in the object.
- Two or more parameters of the same type become one named object argument.
- A boolean (const, variable, prop, field) starts with `is`: `isOpen`, `isWriteAllowed`, `isExpandable`, not `open`, `canWrite`, `hasColumns`.
- A function that answers yes or no starts with `check`, followed by the boolean it returns: `checkIsDropAllowed()` gives `isDropAllowed`. This covers object methods and callbacks such as validators.
- Exceptions: an action that reports whether it happened keeps its verb (`delete()`, `rotate()`; `const isDeleted = await repo.delete(id)`); a type guard (`value is T`) stays `isX` (`isRole`); a hook stays `useX` (`useCheckPermission`); the generic HTML/MUI state names `readOnly` and `disabled` stay as they are, also on our own components; names fixed by a library or the generated API schema (MUI `open`, `disabled`, RTK Query `isError`) stay as they are, and so does a prop of ours that is passed straight on to such a library prop (`<Input error required fullWidth>`).

# API (apps/api)

Follow the `hexagonal-architecture` skill. Project specifics:

- `domain` may import pure shared libs from `libs/` (`@practio/dates`, `@practio/permissions`): deterministic functions and types with no I/O, framework or ambient state. Frameworks (`@nestjs/*`, class-validator, Swagger), ORMs, I/O clients and `process.env` stay out of `domain` and `application`.
- Transactions: when a use case needs several writes to succeed or fail together, it injects `TransactionRunner` (`src/shared/transaction-runner.ts`, token `TRANSACTION_RUNNER`) and wraps that work in `run(...)`. A throw rolls everything back, and a nested `run` joins the outer one. Persistence adapters never inject a TypeORM `Repository` or `EntityManager`; they read `TransactionHost<TransactionalAdapterTypeOrm>#tx`, so they join the active transaction. Lint enforces this under `src/modules`. Keep mail, HTTP calls and other side effects that a rollback can't undo outside `run`. Unit-test use cases with a pass-through fake `{ run: (work) => work() }`. Persistence specs get a host from `createTransactionHost(dataSource)` in `src/shared/database/testing/`.
- Schema changes go through TypeORM migrations in `src/database/migrations/` (`synchronize` is off). After changing an ORM entity, generate a migration with `npm run db:migration:generate -- apps/api/src/database/migrations/<name>`, read the SQL, and add the class to `MIGRATIONS` in `migrations/index.ts`; a new entity also goes in `src/database/entities.ts`. Persistence specs may keep `synchronize: true` on their own test databases.
- Check-then-write (read rows, validate, then insert or update, such as an overlap check) is not safe with a transaction alone: under READ COMMITTED two requests both pass the check. Inside `run`, first take a lock on the key the check depends on, then read. Example: `EmployeeScheduleLock` in `schedules` (a Postgres `pg_advisory_xact_lock` per employee).

# Web app (apps/web)

Follow the `react-feature-architecture` skill. Project specifics:

- Layers: `app → pages → features → entities → shared`. Do not add `widgets/` until pages get too fat.
- Routes are lazy-loaded: each `pages/<slice>/index.ts` exports `loadX()` functions that `app/router/route-config.tsx` uses.
- Server state uses RTK Query with a single `createApi` in `src/shared/api/base-api.ts` (`fakeBaseQuery` + `fetchApi`). Every cache tag is declared in its `RTK_TAGS` enum; slices add endpoints with `baseApi.injectEndpoints` and do not call `enhanceEndpoints({ addTagTypes })`. The store is assembled only in `src/app/store`.
- `src/shared/` segments: `api`, `store`, `components`, `hooks`, `utils`, `config`, `types`, `constants`, `i18n`. They hold no business knowledge: current user, permissions, roles and other domain nouns go in `entities/`.
- If `api` must tell `entities/session` something (for example, refresh failed), use a callback that the session registers with; do not import upward.
- `src/shared/api/schema.ts` is generated by `npm run generate-api -w @practio/web`; do not edit it by hand.
- Import boundaries and kebab-case file names are enforced in `apps/web/eslint.config.mjs` (`eslint-plugin-boundaries`, `eslint-plugin-check-file`).
- Breakpoints are defined only in `src/shared/config/breakpoints.ts` (used by the MUI theme and injected into SCSS). In SCSS use `@include media.up(sm)` / `media.down(sm)` / `media.between(sm, md)`; never write raw px `@media` queries.
