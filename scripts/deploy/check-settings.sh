#!/usr/bin/env bash
# Runs on the CI runner, as the first step of the deploy job.
#
# Decides whether to deploy:
#   - DEPLOY_HOST empty: no server is configured yet, so skip and pass.
#   - DEPLOY_HOST set but a required setting missing: fail with the list.
# Writes isConfigured=true|false to $GITHUB_OUTPUT for the later steps.
# The settings come from the production environment on GitHub (see
# docs/deploy.md); the deploy job passes them as environment variables.
set -euo pipefail

REQUIRED=(
  DEPLOY_USER
  DEPLOY_SSH_KEY
  DEPLOY_PATH
  WEB_ORIGIN
  DB_PASSWORD
  JWT_ACCESS_SECRET
  JWT_REFRESH_SECRET
)

if [ -z "${DEPLOY_HOST:-}" ]; then
  echo "DEPLOY_HOST is not set; skipping the deploy. See docs/deploy.md."
  echo "isConfigured=false" >>"$GITHUB_OUTPUT"
  exit 0
fi

missing=()
for name in "${REQUIRED[@]}"; do
  if [ -z "${!name:-}" ]; then
    missing+=("$name")
  fi
done

if [ "${#missing[@]}" -gt 0 ]; then
  echo "::error::Missing production settings: ${missing[*]}. See docs/deploy.md."
  exit 1
fi

echo "isConfigured=true" >>"$GITHUB_OUTPUT"
