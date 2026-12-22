import { config } from "../config";
import { cloudPayload, hasCloudChampionship, mergeRemote } from "../domain/cloud";
import { normalizeLoadedState } from "../domain/model";
import type { ChampionshipState } from "../domain/types";

function rowPath(id: string) {
  const base = `/tablesdb/${config.appwriteDatabaseId}/tables/${config.appwriteTableId}/rows`;
  return `${base}/${id}`;
}

async function request(method: string, path: string, body?: unknown) {
  const response = await fetch(`${config.appwriteEndpoint}${path}`, {
    method,
    headers: {
      "X-Appwrite-Project": config.appwriteProjectId,
      "Content-Type": "application/json"
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const json = (await response.json().catch(() => ({}))) as {
    message?: string;
    code?: number;
    type?: string;
  };
  if (!response.ok) {
    throw Object.assign(new Error(json.message || response.statusText), {
      code: json.code || response.status,
      type: json.type
    });
  }
  return json;
}

function isNotFound(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const record = error as { code?: number; type?: string };
  return record.code === 404 || String(record.type || "").includes("not_found");
}

export async function fetchChampionshipRow(rowId: string): Promise<ChampionshipState | null> {
  if (!config.appwriteProjectId || !config.appwriteDatabaseId) return null;
  try {
    const row = await request("GET", rowPath(rowId));
    if (!hasCloudChampionship(row)) return null;
    return normalizeLoadedState(mergeRemote(normalizeLoadedState(null), row));
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export async function pushChampionshipRow(rowId: string, state: ChampionshipState): Promise<void> {
  if (!config.appwriteProjectId || !config.appwriteDatabaseId) return;
  const data = cloudPayload(state);
  try {
    await request("PATCH", rowPath(rowId), { data });
  } catch (error) {
    if (!isNotFound(error)) throw error;
    await request("POST", `/tablesdb/${config.appwriteDatabaseId}/tables/${config.appwriteTableId}/rows`, {
      rowId,
      data,
      permissions: ['read("any")', 'update("any")', 'delete("any")']
    });
  }
}