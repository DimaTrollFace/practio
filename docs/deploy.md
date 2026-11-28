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

## Continuous deployment

`.github/workflows/main.yml` runs on every push to `main`. When the `checks` and `e2e` jobs pass, the `deploy` job connects to the server over SSH and runs:

```sh
cd "$DEPLOY_PATH"
git fetch origin main
git reset --hard <the commit this run tested>
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
docker image prune -f
```

Then it requests `$DEPLOY_URL/api/docs` and fails if the site doesn't answer.

- Each run deploys the commit it tested, not whatever `main` points to later.
- A newer push to `main` cancels the older run's checks, and with them its deploy. A deploy that has started is never cancelled, and deploys never overlap.
- Pushes to other branches never deploy.
- Until `DEPLOY_HOST` is set, the job skips the deploy and passes. Once it is set, a missing `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_PATH` or `DEPLOY_URL` fails the job with a list of what's missing.

### One-time setup

1. **On the server**, clone the repository into the deploy folder (for example `/opt/practio`) and create `.env.prod` there, as in [Configuration](#configuration). `git reset --hard` never touches `.env.prod`, because it is gitignored.
2. **Create a deploy-only SSH key** on your own machine, with no passphrase:

   ```sh
   ssh-keygen -t ed25519 -C "practio-deploy" -f practio-deploy -N ""
   ```

   Append `practio-deploy.pub` to `~/.ssh/authorized_keys` of the deploy user on the server. That user must be able to run `docker` and own the deploy folder.

3. **In GitHub**, go to Settings → Environments → New environment, and create an environment named `production`. Under _Deployment branches and tags_, choose _Selected branches_ and add `main`.
4. **Add these as environment secrets** of `production`:

   | Secret           | Value                                                       |
   | ---------------- | ----------------------------------------------------------- |
   | `DEPLOY_HOST`    | Server IP or hostname                                       |
   | `DEPLOY_USER`    | SSH user                                                    |
   | `DEPLOY_SSH_KEY` | Contents of the private key file `practio-deploy`           |
   | `DEPLOY_PATH`    | Repository folder on the server, for example `/opt/practio` |
   | `DEPLOY_URL`     | Public URL without a trailing slash, `https://<DOMAIN>`     |
   | `DEPLOY_PORT`    | Optional, when SSH doesn't listen on 22                     |

5. Delete the local copy of the private key once it's saved in GitHub.

## Notes

- Auth cookies are `Secure` in production, so the app must be served over HTTPS.
- Ports 80 and 443 (TCP) and 443 (UDP) must be reachable for the ACME challenge and HTTP/3. Postgres is never published.
- Without a domain, `<ip>.sslip.io` works as `DOMAIN` and still gets a valid certificate.
