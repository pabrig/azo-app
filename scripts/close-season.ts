/**
 * Cierra la temporada activa (archivo en Appwrite + local) y deja `main` en blanco para la siguiente.
 *
 *   npx tsx scripts/close-season.ts              # dry-run (muestra resumen)
 *   npx tsx scripts/close-season.ts --apply      # escribe season-2026 + reset main → 2027
 *
 * Requiere red; usa los mismos IDs que src/config.ts (o variables VITE_APPWRITE_*).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { cloudPayload, cloudView, hasCloudChampionship } from "../src/domain/cloud.ts";
import { normalizeLoadedState } from "../src/domain/model.ts";
import { storedSnapshot } from "../src/domain/mutations.ts";
import {
  builtInSeasonIndex,
  closeSeasonAndOpen,
  cloudRowForArchive,
  type SeasonIndex
} from "../src/domain/seasons.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const CHAMP_ID = "main";

const config = {
  appwriteEndpoint: (process.env.VITE_APPWRITE_ENDPOINT || "https://nyc.cloud.appwrite.io/v1").replace(/\/$/, ""),
  appwriteProjectId: process.env.VITE_APPWRITE_PROJECT_ID || "6ac29fc000257d92bdc4",
  appwriteDatabaseId: process.env.VITE_APPWRITE_DATABASE_ID || "6ac2a2b100201252c574",
  appwriteTableId: process.env.VITE_APPWRITE_TABLE_ID || "championship"
};

async function request(method: string, path: string, body?: unknown) {
  const response = await fetch(`${config.appwriteEndpoint}${path}`, {
    method,
    headers: {
      "X-Appwrite-Project": config.appwriteProjectId,
      "Content-Type": "application/json"
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const json = (await response.json().catch(() => ({}))) as { message?: string; code?: number; type?: string };
  if (!response.ok) {
    throw Object.assign(new Error(json.message || response.statusText), { code: json.code });
  }
  return json;
}

function rowPath(id: string) {
  return `/tablesdb/${config.appwriteDatabaseId}/tables/${config.appwriteTableId}/rows/${id}`;
}

async function getRow(id: string) {
  try {
    return (await request("GET", rowPath(id))) as Record<string, unknown>;
  } catch (error) {
    const code = (error as { code?: number }).code;
    if (code === 404) return null;
    throw error;
  }
}

async function pushRow(rowId: string, state: ReturnType<typeof normalizeLoadedState>) {
  const data = cloudPayload(state);
  try {
    await request("PATCH", rowPath(rowId), { data });
  } catch (error) {
    if ((error as { code?: number }).code !== 404) throw error;
    await request("POST", `/tablesdb/${config.appwriteDatabaseId}/tables/${config.appwriteTableId}/rows`, {
      rowId,
      data,
      permissions: ['read("any")', 'update("any")', 'delete("any")']
    });
  }
}

function summarizeRow(label: string, row: Record<string, unknown> | null) {
  if (!row || !hasCloudChampionship(row)) {
    console.log(`  ${label}: (vacío o no existe)`);
    return;
  }
  const view = cloudView(row);
  console.log(
    `  ${label}: ${view.sailors.length} inscriptos, ${view.events.length} fechas` +
      (view.events[0]?.date ? ` (1ª: ${view.events[0].name} ${view.events[0].date})` : "")
  );
}

async function main() {
  const apply = process.argv.includes("--apply");
  const indexPath = join(ROOT, "scripts", "output", "season-index.json");
  let index: SeasonIndex = builtInSeasonIndex();
  if (process.argv.includes("--from-saved-index")) {
    try {
      const raw = await import("node:fs").then((fs) =>
        fs.existsSync(indexPath) ? fs.readFileSync(indexPath, "utf8") : null
      );
      if (raw) index = JSON.parse(raw) as SeasonIndex;
    } catch {
      /* built-in */
    }
  }

  const closingId = index.activeId;
  const nextSeason = index.seasons.find((item) => Number(item.id) > Number(closingId));
  if (!nextSeason) {
    console.error("No hay temporada siguiente en el índice.");
    process.exit(1);
  }

  console.log(`Temporada a cerrar: ${closingId}`);
  console.log(`Temporada a abrir:  ${nextSeason.id}`);
  console.log(apply ? "\nModo APPLY\n" : "\nDry-run (agregá --apply para escribir)\n");

  const mainRow = await getRow(CHAMP_ID);
  summarizeRow("main (actual)", mainRow);

  const archiveId = cloudRowForArchive(closingId);
  const archiveState = mainRow && hasCloudChampionship(mainRow) ? cloudView(mainRow) : normalizeLoadedState(null);
  const { index: nextIndex, nextState } = closeSeasonAndOpen(
    index,
    closingId,
    nextSeason.id,
    archiveState.seasonEpoch ?? 0
  );

  console.log("\nDespués del cierre:");
  console.log(
    `  main → ${nextSeason.id}: ${nextState.sailors.length} inscriptos, ${nextState.events.length} fechas` +
      (nextState.events[0] ? ` (1ª: ${nextState.events[0].name} ${nextState.events[0].date})` : "")
  );
  console.log(`  archivo ${archiveId}: ${archiveState.sailors.length} inscriptos, ${archiveState.events.length} fechas`);

  const outDir = join(ROOT, "scripts", "output");
  mkdirSync(outDir, { recursive: true });

  const snapshot = storedSnapshot(nextState);
  const localPath = join(outDir, "championship-local.json");
  const publicPath = join(ROOT, "public", "dev-championship.json");

  writeFileSync(localPath, JSON.stringify(snapshot, null, 2));
  writeFileSync(publicPath, JSON.stringify(snapshot, null, 2));
  writeFileSync(indexPath, JSON.stringify(nextIndex, null, 2));

  if (!apply) {
    console.log("\nArchivos locales de 2027 (sin tocar Appwrite):");
    console.log(" ", localPath);
    console.log(" ", publicPath);
    console.log(" ", indexPath);
    console.log("\nEjecutá: npx tsx scripts/close-season.ts --apply");
    return;
  }

  console.log("\nSubiendo archivo de temporada…");
  await pushRow(archiveId, archiveState);
  console.log("Reseteando main…");
  await pushRow(CHAMP_ID, nextState);

  const verifyMain = await getRow(CHAMP_ID);
  const verify = verifyMain && hasCloudChampionship(verifyMain) ? cloudView(verifyMain) : null;
  console.log("\nVerificación Appwrite main:");
  if (verify) {
    console.log(`  ${verify.sailors.length} inscriptos, ${verify.events.length} fechas`);
  } else {
    console.log("  no se pudo leer");
  }

  console.log("\nListo. En cada navegador ejecutá (consola en la app):");
  console.log(`  localStorage.setItem('cna_vela_seasons_v1', '${JSON.stringify(nextIndex)}');`);
  console.log(`  localStorage.setItem('cna_vela_state_v2', '${JSON.stringify(snapshot)}');`);
  console.log("  localStorage.removeItem('cna_vela_competitor_v1');");
  console.log("  location.reload();");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});