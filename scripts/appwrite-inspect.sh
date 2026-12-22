#!/usr/bin/env bash
# Resumen de filas del campeonato en Appwrite (lectura guest, como la PWA).
set -euo pipefail

ENDPOINT="${APPWRITE_ENDPOINT:-https://nyc.cloud.appwrite.io/v1}"
ENDPOINT="${ENDPOINT%/}"
PROJECT_ID="${APPWRITE_PROJECT_ID:-6ac29fc000257d92bdc4}"
DATABASE_ID="${APPWRITE_DATABASE_ID:-6ac2a2b100201252c574}"
TABLE_ID="${APPWRITE_TABLE_ID:-championship}"

rows=(main season-2026 season-2027)

for row in "${rows[@]}"; do
  echo "======== $row ========"
  body="$(mktemp)"
  code="$(curl -sS -o "$body" -w "%{http_code}" \
    -H "X-Appwrite-Project: ${PROJECT_ID}" \
    -H "Content-Type: application/json" \
    "${ENDPOINT}/tablesdb/${DATABASE_ID}/tables/${TABLE_ID}/rows/${row}")"
  echo "HTTP ${code}"
  if [[ "$code" != "200" ]]; then
    head -c 400 "$body" || true
    echo
    rm -f "$body"
    continue
  fi
  APPWRITE_ROW_FILE="$body" node <<'NODE'
const fs = require("fs");
const r = JSON.parse(fs.readFileSync(process.env.APPWRITE_ROW_FILE, "utf8"));
let sailors = [];
let wrapped = {};
try {
  sailors = typeof r.sailors === "string" ? JSON.parse(r.sailors || "[]") : r.sailors || [];
} catch (_) {}
try {
  wrapped = typeof r.events === "string" ? JSON.parse(r.events || "{}") : r.events || {};
} catch (_) {}
const fechas = Array.isArray(wrapped.fechas) ? wrapped.fechas : [];
console.log("$updatedAt:", r.$updatedAt);
console.log("inscriptos:", sailors.length);
for (const s of sailors.slice(0, 8)) {
  console.log(`  · ${s.sailNumber} ${s.name} → fechas ${JSON.stringify(s.fechas || [])}`);
}
if (sailors.length > 8) console.log(`  … +${sailors.length - 8} más`);
console.log("fechas:", fechas.length);
for (const e of fechas) {
  const scores = e.scores || {};
  const ids = Object.keys(scores);
  let filled = 0;
  for (const id of ids) {
    for (const cell of scores[id] || []) {
      if (cell != null && String(cell).trim()) filled += 1;
    }
  }
  console.log(
    `  · ${e.id} | ${e.name} | ${e.date || "sin fecha"} | resultados: ${ids.length} timoneles, ${filled} celdas`
  );
}
NODE
  rm -f "$body"
done