#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
if [[ "${1:-}" == stop ]]; then
  docker compose --env-file .env.demo -f compose.demo.yml down
  exit
fi
if [[ ! -f .env.demo ]]; then
  umask 077
  printf 'DEMO_DB_PASSWORD=%s\nDEMO_JWT_SECRET=%s\nIMAGE_TAG=local\n' \
    "$(openssl rand -hex 24)" "$(openssl rand -hex 48)" > .env.demo
fi
grep -q '^DEMO_RABBITMQ_PASSWORD=' .env.demo ||
  printf 'DEMO_RABBITMQ_PASSWORD=%s\n' "$(openssl rand -hex 24)" >> .env.demo
if [[ "${1:-}" == build ]]; then
  docker compose --env-file .env.demo -f compose.demo.yml build
fi
docker compose --env-file .env.demo -f compose.demo.yml up -d --wait --wait-timeout 180
node scripts/devops/smoke.mjs
