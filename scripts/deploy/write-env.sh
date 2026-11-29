#!/usr/bin/env bash
# Runs on the CI runner. Puts the two files the server needs into bundle/:
#   docker-compose.prod.yml   copied from the repository
#   .env.prod                 the production settings, plus IMAGE_TAG
#
# The settings come from the production environment on GitHub; the deploy job
# passes them as environment variables. IMAGE_TAG is GITHUB_SHA, the commit
# this run tested, so the server starts exactly the images CI built for it.
set -euo pipefail

cd "$(dirname "$0")/../.."

REQUIRED=(
  WEB_ORIGIN
  DB_PASSWORD
  JWT_ACCESS_SECRET
  JWT_REFRESH_SECRET
)
# Without SMTP_HOST, password reset links go to the API log.
OPTIONAL=(
  PASSWORD_RESET_TTL_SECONDS
  SMTP_HOST
  SMTP_PORT
  SMTP_SECURE
  SMTP_USER
  SMTP_PASSWORD
)

mkdir -p bundle
cp docker-compose.prod.yml bundle/

# Only the owner can read the settings file.
umask 077
{
  echo "# Written by the deploy job from the production environment on GitHub."
  echo "# Edits here are overwritten on the next deploy; change the settings there."
  echo "IMAGE_TAG=$GITHUB_SHA"

  for name in "${REQUIRED[@]}"; do
    echo "$name=${!name}"
  done

  for name in "${OPTIONAL[@]}"; do
    value="${!name:-}"
    if [ -n "$value" ]; then
      echo "$name=$value"
    fi
  done

  # Quoted: the value has spaces and angle brackets.
  if [ -n "${MAIL_FROM:-}" ]; then
    echo "MAIL_FROM=\"$MAIL_FROM\""
  fi
} >bundle/.env.prod

echo "Wrote bundle/docker-compose.prod.yml and bundle/.env.prod for $GITHUB_SHA."
