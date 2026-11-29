# Deployment

Single-host Docker Compose stack. CI builds the images and pushes them to GitHub Container Registry (GHCR); the server only pulls and runs them.

```
push to main ─▶ CI: checks, e2e ─▶ build images ─▶ ghcr.io/dimatrollface/practio-*:<sha>
                                                              │
server: git reset to <sha>, docker compose pull && up ◀───────┘

:443 ──▶ web (Caddy) ──/api/*──▶ api (NestJS :3000) ──▶ postgres (volume)
              └─ /* ──▶ SPA (index.html fallback)
```

| Service    | Image                                 | Built from                  | Notes                                                                                             |
| ---------- | ------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------- |
| `web`      | `ghcr.io/dimatrollface/practio-web`   | `docker/Dockerfile#web`     | Caddy: automatic Let's Encrypt TLS for `DOMAIN`, serves `apps/web/dist`, proxies `/api`           |
| `api`      | `ghcr.io/dimatrollface/practio-api`   | `docker/Dockerfile#api`     | Webpack bundle plus pruned production deps (`nx run @practio/api:prune`); runs migrations on boot |
| `postgres` | `postgres:17-alpine`                  |                             | Internal network only; data in the `postgres-data` volume                                         |
| `seed`     | `ghcr.io/dimatrollface/practio-tools` | `docker/Dockerfile#builder` | `tools` profile, one-off demo data                                                                |

Every image is tagged with the commit SHA and `latest`. Because nothing is built on the server, a small VM is enough: 1 GB of RAM plus 2 GB of swap (for example a Hetzner CPX02).

## Configuration

`cp .env.prod.example .env.prod`. Required: `DOMAIN`, `DB_PASSWORD`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`. Compose refuses to start without the first two, and the API validates all its settings at startup (`apps/api/src/shared/config/environment.ts`). Compose sets `NODE_ENV=production`, `TRUST_PROXY=1` and `WEB_ORIGIN=https://$DOMAIN`. With `SMTP_HOST` empty, password reset links go to the API log.

`IMAGE_TAG` picks the image version. The deploy job writes it into `.env.prod`; without it, compose uses `latest`.

## Commands

On the server (no Node.js needed):

```sh
alias dc='docker compose -f docker-compose.prod.yml --env-file .env.prod'

dc pull api web && dc up -d --no-build   # start or update to IMAGE_TAG
dc --profile tools run --rm seed         # demo data; re-run to shift dates to today
dc logs -f api
dc exec postgres pg_dump -U practio practio > backup.sql
```

The same commands are available as `npm run prod:up`, `prod:down`, `prod:logs` and `prod:seed`.

**Rollback:** set `IMAGE_TAG=<an older commit SHA>` in `.env.prod`, then `dc pull api web && dc up -d --no-build`. The next deploy sets it back to the newest commit. Migrations aren't reverted automatically.

**Nightly demo reset** (optional, for a public demo): re-run the seed every night so the demo clinic's appointments stay on current dates and visitors' edits disappear. As the deploy user, `crontab -e`:

```
0 3 * * * cd /opt/practio && docker compose -f docker-compose.prod.yml --env-file .env.prod --profile tools run --rm seed >> /tmp/practio-seed.log 2>&1
```

## Continuous deployment

`.github/workflows/main.yml` runs on every push to `main`:

1. `checks` and `e2e` run the tests.
2. `publish` builds the `api`, `web` and `tools` images and pushes them to GHCR, tagged with the commit SHA.
3. `deploy` connects to the server over SSH and runs:

   ```sh
   cd "$DEPLOY_PATH"
   git fetch origin main
   git reset --hard <the commit this run tested>   # compose file and Caddyfile
   # writes IMAGE_TAG=<that commit> into .env.prod
   docker image prune -af   # frees the old seed image first; a 10 GB disk can't hold two sets
   docker compose -f docker-compose.prod.yml --env-file .env.prod --profile tools pull api web seed
   docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --no-build
   # removes images of older commits, so the disk doesn't fill up
   ```

   Then it requests `$DEPLOY_URL/api/docs` and fails if the site doesn't answer.

- Each run deploys the images of the commit it tested, not whatever `main` points to later.
- A newer push to `main` cancels the older run's checks and publish, and with them its deploy. A deploy that has started is never cancelled, and deploys never overlap.
- Pushes to other branches never publish or deploy.
- Until `DEPLOY_HOST` is set, the job skips the deploy and passes. Once it is set, a missing `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_PATH` or `DEPLOY_URL` fails the job with a list of what's missing.

### One-time setup

1. **Create the server**: Ubuntu 24.04, at least 1 GB of RAM, your SSH key, and a firewall that allows TCP 22, 80 and 443 and UDP 443.
2. **Prepare it** as root:

   ```sh
   adduser deploy
   curl -fsSL https://get.docker.com | sh
   usermod -aG docker deploy
   # 2 GB of swap, for spikes such as the seed
   fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
   echo '/swapfile none swap sw 0 0' >> /etc/fstab
   mkdir -p /opt/practio && chown deploy:deploy /opt/practio
   ```

3. **As `deploy`**, clone the repository into the deploy folder and create `.env.prod` there, as in [Configuration](#configuration):

   ```sh
   git clone https://github.com/DimaTrollFace/practio.git /opt/practio
   cd /opt/practio && cp .env.prod.example .env.prod
   ```

   `git reset --hard` never touches `.env.prod`, because it is gitignored. Don't start the stack yet: the images exist only after the first `publish`.

4. **Create a deploy-only SSH key** on your own machine, with no passphrase, and install it for the deploy user:

   ```sh
   ssh-keygen -t ed25519 -C "practio-deploy" -f practio-deploy -N ""
   ssh-copy-id -i practio-deploy.pub deploy@<server-ip>
   ```

5. **In GitHub**, go to Settings → Environments → New environment, and create an environment named `production`. Under _Deployment branches and tags_, choose _Selected branches_ and add `main`.
6. **Add these as environment secrets** of `production`:

   | Secret           | Value                                                       |
   | ---------------- | ----------------------------------------------------------- |
   | `DEPLOY_HOST`    | Server IP or hostname                                       |
   | `DEPLOY_USER`    | SSH user, `deploy`                                          |
   | `DEPLOY_SSH_KEY` | Contents of the private key file `practio-deploy`           |
   | `DEPLOY_PATH`    | Repository folder on the server, for example `/opt/practio` |
   | `DEPLOY_URL`     | Public URL without a trailing slash, `https://<DOMAIN>`     |
   | `DEPLOY_PORT`    | Optional, when SSH doesn't listen on 22                     |

7. Delete the local copy of the private key once it's saved in GitHub.
8. **Push to `main`** (or re-run the latest workflow from the Actions tab). The packages are linked to this public repository and public too, so the server pulls them without logging in. If the repository is ever made private, the packages become private with it, and the server needs `docker login ghcr.io` with a token that has `read:packages`.
9. Optionally, load the demo data once (`dc --profile tools run --rm seed`) and add the nightly reset.

## Notes

- Auth cookies are `Secure` in production, so the app must be served over HTTPS.
- Ports 80 and 443 (TCP) and 443 (UDP) must be reachable for the ACME challenge and HTTP/3. Postgres is never published.
- Without a domain, `<ip>.sslip.io` works as `DOMAIN` and still gets a valid certificate.
- To build and run the same stack on your own machine, use `npm run prod:local:up` (see the README).
