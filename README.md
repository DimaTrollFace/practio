# Practio

## Run locally

Postgres runs in Docker. Seed the demo account, then start the web app. That also starts the API.

```sh
npm run db:up
npm run db:seed
npm run start:dev
```

Sign in as `demo@practio.dev` with password `practio`. Running the seed again restores that password.
