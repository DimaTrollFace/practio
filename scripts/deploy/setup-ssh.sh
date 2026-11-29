#!/usr/bin/env bash
# Runs on the CI runner. Lets the later steps reach the server as `server`:
#   scp <files> server:<path>     ssh server <command>
#
# Writes the deploy key and an SSH config entry, and records the server's host
# key. Expects DEPLOY_HOST, DEPLOY_USER, DEPLOY_SSH_KEY and optionally
# DEPLOY_PORT (default 22).
set -euo pipefail

port="${DEPLOY_PORT:-22}"

install -d -m 700 ~/.ssh

# printf adds the final newline that a pasted key often lacks; ssh needs it.
printf '%s\n' "$DEPLOY_SSH_KEY" >~/.ssh/deploy_key
chmod 600 ~/.ssh/deploy_key

cat >>~/.ssh/config <<EOF
Host server
  HostName $DEPLOY_HOST
  User $DEPLOY_USER
  Port $port
  IdentityFile $HOME/.ssh/deploy_key
  IdentitiesOnly yes
EOF
chmod 600 ~/.ssh/config

# Trusts the host key seen now (the runner is new on every run).
ssh-keyscan -p "$port" -H "$DEPLOY_HOST" >>~/.ssh/known_hosts 2>/dev/null

echo "SSH ready for $DEPLOY_USER@$DEPLOY_HOST:$port."
