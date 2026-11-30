#!/usr/bin/env bash
# Runs on the server, in the deploy folder (DEPLOY_PATH). That folder holds
# only docker-compose.prod.yml and .env.prod, both copied there by the deploy
# job. The job pipes this script over SSH, so it never lives on the server:
#
#   ssh server 'cd /opt/practio && bash -s' < scripts/deploy/on-server.sh
#
# The same command, with deploy@<server-ip> instead of `server`, redeploys by
# hand. IMAGE_TAG in .env.prod decides which commit's images run.
set -euo pipefail

IMAGES_PREFIX="ghcr.io/d-nevolnichenko/practio-"

compose() {
  docker compose -f docker-compose.prod.yml --env-file .env.prod "$@"
}

read_setting() {
  local name="$1"
  grep "^$name=" .env.prod | cut -d= -f2-
}

# Postgres keeps the password it was created with. This sets it to
# DB_PASSWORD, so the GitHub secret is the only place to change it. Inside
# the container no password is needed. psql reads the value from an
# environment variable and quotes it, so it never shows up in a command line.
sync_database_password() {
  local db_password
  db_password="$(read_setting DB_PASSWORD)"

  compose up -d --wait postgres
  # The single quotes are on purpose: $POSTGRES_USER and $POSTGRES_DB expand
  # inside the container, not here.
  # shellcheck disable=SC2016
  PW="$db_password" compose exec -T -e PW postgres \
    sh -c 'psql -v ON_ERROR_STOP=1 -q -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'SQL'
\getenv pw PW
ALTER ROLE CURRENT_USER PASSWORD :'pw';
SQL
}

remove_other_commits_images() {
  local image_tag="$1"

  docker images --format '{{.Repository}}:{{.Tag}}' |
    grep "^$IMAGES_PREFIX" |
    grep -v ":$image_tag\$" |
    xargs -r docker rmi || true
  docker image prune -f
}

# Everything runs from main, after bash has read the whole script: it arrives
# on stdin, and a command reading stdin mid-way would otherwise eat the rest.
main() {
  local image_tag
  image_tag="$(read_setting IMAGE_TAG)"
  echo "Deploying $image_tag"

  chmod 600 .env.prod

  # Free disk first: drop images no container uses (the previous seed image).
  # A 10 GB disk can't hold two sets of images at once.
  docker image prune -af

  compose --profile tools pull api web seed
  sync_database_password
  compose up -d --no-build --remove-orphans

  # Older commits' images would fill the disk.
  remove_other_commits_images "$image_tag"

  compose ps
}

main "$@"
