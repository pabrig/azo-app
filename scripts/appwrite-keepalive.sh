#!/usr/bin/env bash
# Ping ligero a Appwrite Cloud para evitar pausa por inactividad en el plan gratuito.
# Misma ruta que usa la app (lectura guest del row del campeonato).
set -euo pipefail

ENDPOINT="${APPWRITE_ENDPOINT:-https://nyc.cloud.appwrite.io/v1}"
ENDPOINT="${ENDPOINT%/}"
PROJECT_ID="${APPWRITE_PROJECT_ID:-6ac29fc000257d92bdc4}"
DATABASE_ID="${APPWRITE_DATABASE_ID:-6ac2a2b100201252c574}"
TABLE_ID="${APPWRITE_TABLE_ID:-championship}"
ROW_ID="${APPWRITE_ROW_ID:-main}"

URL="${ENDPOINT}/tablesdb/${DATABASE_ID}/tables/${TABLE_ID}/rows/${ROW_ID}"

body="$(mktemp)"
trap 'rm -f "$body"' EXIT

http_code="$(
  curl -sS -o "$body" -w "%{http_code}" \
    -H "X-Appwrite-Project: ${PROJECT_ID}" \
    -H "Content-Type: application/json" \
    "$URL"
)"

if [[ "$http_code" != "200" ]]; then
  echo "Appwrite keepalive failed: HTTP ${http_code}" >&2
  head -c 500 "$body" >&2 || true
  echo >&2
  exit 1
fi

echo "Appwrite keepalive OK (HTTP ${http_code}, project ${PROJECT_ID})"