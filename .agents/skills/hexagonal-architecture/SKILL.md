---
name: hexagonal-architecture
description: Use when adding or changing code in the NestJS API. Covers ports and adapters, context folder layout, dependency direction, plain CRUD modules, and use-case wiring. Trigger on "where does this API code go", "new use case", "hexagonal", "ports and adapters", "apps/api module". Do not use for the React app — see the react-feature-architecture skill.
metadata:
  category: backend
  version: 1.0.0
  tags: [architecture, hexagonal, nestjs, ports-adapters]
---

# Hexagonal Architecture

## Purpose

Keep business rules free of Nest, HTTP, and the database, so a context can change its storage or transport without rewriting its use cases.

## When to Use

- Adding a module, use case, controller, or repository under `apps/api`.
- Deciding whether a context is hexagonal or a plain CRUD module.
- Reviewing an API change for a layering violation.
- Moving code into `libs/` because a second project needs it.

## Capabilities

- Context folder layout for domain, application, and adapters.
- Dependency rules: adapters depend inward, contexts stay isolated.
- The CRUD exception for modules that only store and read data.
- Naming, controller, error, and persistence conventions.
- Framework-free use cases wired with a Nest factory.

## Inputs

- The business area and whether it has invariants, state transitions, or permissions.
- The entry point: HTTP, another context, or a scheduled job.
- What the context must call outside itself: database, JWT, mail, another module.

## Outputs

- A self-contained module under `apps/api/src/modules/<context>/`.
- Ports the core owns, and adapters that are the only Nest and I/O code.
- Tests matched to the layer that owns the behavior.

## Workflow

1. **Choose the module shape** — Use the full hexagonal layout when the context has business rules. A module that only stores and reads data stays a plain Nest module.
2. **Place code by direction of the call** — `in` means the outside calls us (a controller calls a use case). `out` means we call the outside (a use case calls a repository). The request path is `adapters/in` → use case → `ports/out` ← `adapters/out`.
3. **Point dependencies inward** — `adapters` → `application` → `domain`. Domain imports only domain. Application imports domain and never `@nestjs/*`, an ORM, `express`, `axios`, or `process.env`.
4. **Keep contexts sealed** — A context reaches another context only through that module's exports (an in-port or a CRUD service), and only from its own `adapters/out`, behind its own out-port.
5. **Wire use cases in the module** — Use cases are plain classes with one `execute()`. The context module builds them with `useFactory` and binds each out-port Symbol to an adapter.
6. **Map at the edges** — Controllers validate a DTO, call the use case, and return a response DTO. Domain errors become HTTP status codes in an exception filter. ORM models stay inside `adapters/out`.

## Best Practices

- The core (`domain` + `application`) knows nothing about Nest, databases, or HTTP. Adapters are the only place frameworks and I/O live.
- Domain errors carry no HTTP status. `UserNotFoundError` is mapped in `adapters/in/http`.
- A CRUD service returns a plain type (`User`), never an ORM entity or a TypeORM API. The ORM file is not exported.
- When a CRUD module grows invariants, state transitions, or permissions, migrate it to the hexagonal layout.
- Code moves to `libs/` only when a second project needs it.
- `shared/` inside the API is for cross-context helpers (config, base classes), not business rules.
- `main.ts` only bootstraps: prefix, pipes, filters, and port. `app.module.ts` imports context modules and global infrastructure.

## Examples

**Hexagonal context:**

```text
apps/api/src/
  main.ts                  # bootstrap only: prefix, pipes, filters, port
  app.module.ts            # context modules + global infra (config, DB)
  modules/
    <context>/             # one business area, self-contained
      domain/
        entities/          # identity + lifecycle (User, Session)
        value-objects/     # immutable, compared by value (Email, UserId)
        errors/            # domain errors, no HTTP codes
      application/
        ports/
          in/              # what the context offers
          out/             # what the context needs, plus DI tokens
        use-cases/         # one class per use case, single execute()
      adapters/
        in/http/           # controllers, DTOs, mappers, exception filters
        out/
          persistence/     # repositories (DB, in-memory fakes)
          <kind>/          # security, mail, and other driven adapters
      <context>.module.ts  # binds ports to adapters, creates use cases
  shared/                  # cross-context helpers, no business logic
```

**Plain CRUD module** (for example, `users`):

```text
modules/users/
  users.module.ts        # exports only UsersService
  users.service.ts       # @Injectable, uses TypeORM Repository directly
  user.orm-entity.ts     # ORM model, never exported
  user.ts                # public plain type returned by the service
```

Another module calls `UsersService` only from its own `adapters/out`, behind a port such as `UserLookup`.

**Names:**

| What | Pattern | Example |
|---|---|---|
| Use case | `<Verb><Noun>UseCase` | `CreateUserUseCase` in `create-user.use-case.ts` |
| Port | interface + `Symbol` token | `UserRepository`, `USER_REPOSITORY` |
| Adapter | `<Technology><Port>` | `PrismaUserRepository`, `InMemoryUserRepository` |

**Imports:**

| Layer | May import | Must not import |
|---|---|---|
| `domain` | only `domain` | everything else |
| `application` | `domain` | `@nestjs/*`, ORM, `express`, `axios`, `process.env` |
| `adapters` | `application`, `domain`, `libs` | other contexts' internals |

**Wiring.** Use cases have no `@Injectable`:

```typescript
// application/ports/out/user.repository.ts
export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

export interface UserRepository {
  findById(id: UserId): Promise<User | null>;
}

// application/use-cases/get-user.use-case.ts
export class GetUserUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(id: UserId): Promise<User> {
    const user = await this.users.findById(id);
    if (!user) throw new UserNotFoundError(id);

    return user;
  }
}

// users.module.ts
@Module({
  controllers: [UsersController],
  providers: [
    { provide: USER_REPOSITORY, useClass: InMemoryUserRepository },
    {
      provide: GetUserUseCase,
      useFactory: (users: UserRepository) => new GetUserUseCase(users),
      inject: [USER_REPOSITORY],
    },
  ],
})
export class UsersModule {}
```

## Notes

- The rule that keeps a large API changeable is "dependencies point inward, and contexts do not import each other's internals."
- Test `domain` and `application` as unit tests with in-memory fakes of out-ports, without `@nestjs/testing`. Test adapters with `@nestjs/testing` for controllers and a real database for repositories. Cover the HTTP path in `apps/api-e2e`.
