# Deployment

Single-host Docker Compose stack, built on the host from this repository.

```
:443 ──▶ web (Caddy) ──/api/*──▶ api (NestJS :3000) ──▶ postgres (volume)
              └─ /* ──▶ SPA (index.html fallback)
```

| Service    | Image / target              | Notes                                                                                             |
| ---------- | --------------------------- | ------------------------------------------------------------------------------------------------- |
| `web`      | `docker/Dockerfile#web`     | Caddy: automatic Let's Encrypt TLS for `DOMAIN`, serves `apps/web/dist`, proxies `/api`           |
| `api`      | `docker/Dockerfile#api`     | Webpack bundle plus pruned production deps (`nx run @practio/api:prune`); runs migrations on boot |
| `postgres` | `postgres:17-alpine`        | Internal network only; data in the `postgres-data` volume                                         |
| `seed`     | `docker/Dockerfile#builder` | `tools` profile, one-off demo data                                                                |

## Configuration

`cp .env.prod.example .env.prod`. Required: `DOMAIN`, `DB_PASSWORD`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`. Compose refuses to start without the first two, and the API validates all its settings at startup (`apps/api/src/shared/config/environment.ts`). Compose sets `NODE_ENV=production`, `TRUST_PROXY=1` and `WEB_ORIGIN=https://$DOMAIN`. With `SMTP_HOST` empty, password reset links go to the API log.

## Commands

```sh
alias dc='docker compose -f docker-compose.prod.yml --env-file .env.prod'

dc up -d --build                   # deploy / update (after git pull)
dc --profile tools run --rm seed   # demo data; re-run to shift dates to today
dc logs -f api
dc exec postgres pg_dump -U practio practio > backup.sql
```

The same commands are available as `npm run prod:up`, `prod:down`, `prod:logs` and `prod:seed`.

## Notes

- Auth cookies are `Secure` in production, so the app must be served over HTTPS.
- Ports 80 and 443 (TCP) and 443 (UDP) must be reachable for the ACME challenge and HTTP/3. Postgres is never published.
- Without a domain, `<ip>.sslip.io` works as `DOMAIN` and still gets a valid certificate.
