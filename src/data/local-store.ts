import { normalizeLoadedState } from "../domain/model";
import { storedSnapshot } from "../domain/mutations";
import {
  archiveStorageKey,
  builtInSeasonIndex,
  SEASON_INDEX_KEY,
  type SeasonIndex
} from "../domain/seasons";
import type { ChampionshipState } from "../domain/types";

export const STORAGE_KEY = "cna_vela_state_v2";
export const LEGACY_KEY = "cna_vela_state_v1";
export const ADMIN_KEY = "cna_vela_admin";
export const VIEW_SEASON_KEY = "cna_vela_view_season";
export const COMPETITOR_KEY = "cna_vela_competitor_v1";

type CompetitorBookmark = { seasonId: string; sailorId: string };

export function readCompetitorSailorId(seasonId: string): string | null {
  try {
    const raw = localStorage.getItem(COMPETITOR_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CompetitorBookmark;
    if (parsed.seasonId !== seasonId || !parsed.sailorId) return null;
    return parsed.sailorId;
  } catch {
    return null;
  }
}

export function writeCompetitorSailorId(seasonId: string, sailorId: string) {
  try {
    const payload: CompetitorBookmark = { seasonId, sailorId };
    localStorage.setItem(COMPETITOR_KEY, JSON.stringify(payload));
  } catch {
    /* sin espacio */
  }
}

export function clearCompetitorSailorId() {
  try {
    localStorage.removeItem(COMPETITOR_KEY);
  } catch {
    /* noop */
  }
}

export function loadLocalState(): ChampionshipState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
    if (!raw) return withFechaQuery(normalizeLoadedState(null));
    return withFechaQuery(normalizeLoadedState(JSON.parse(raw)));
  } catch {
    return withFechaQuery(normalizeLoadedState(null));
  }
}

function withFechaQuery(state: ChampionshipState): ChampionshipState {
  const fechaParam = new URLSearchParams(location.search).get("fecha");
  if (fechaParam && state.events.some((event) => event.id === fechaParam)) {
    return { ...state, fecha: fechaParam };
  }
  return state;
}

export function persistLocal(state: ChampionshipState): string | null {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(storedSnapshot(state)));
    return null;
  } catch {
    return "Sin espacio para guardar un documento tan grande";
  }
}

export function clearLocalState() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(LEGACY_KEY);
}

function normalizeSeasonIndex(parsed: SeasonIndex): SeasonIndex {
  const fallback = builtInSeasonIndex();
  const archived =
    parsed.archivedCloudRows && typeof parsed.archivedCloudRows === "object"
      ? parsed.archivedCloudRows
      : {};
  let activeId = parsed.activeId || fallback.activeId;
  // No inferir la temporada activa por el año de una fecha: evita tratar 2027 como activa
  // con el documento `main` lleno de fechas 2026.
  if (activeId !== fallback.activeId && !archived[activeId] && !Object.keys(archived).length) {
    const activeYear = Number.parseInt(activeId, 10);
    const defaultYear = Number.parseInt(fallback.activeId, 10);
    if (Number.isFinite(activeYear) && Number.isFinite(defaultYear) && activeYear > defaultYear) {
      activeId = fallback.activeId;
    }
  }
  return {
    activeId,
    seasons: parsed.seasons?.length ? parsed.seasons : fallback.seasons,
    archivedCloudRows: archived
  };
}

export function loadSeasonIndex(): SeasonIndex {
  try {
    const raw = localStorage.getItem(SEASON_INDEX_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SeasonIndex;
      if (parsed.activeId && Array.isArray(parsed.seasons) && parsed.seasons.length) {
        return normalizeSeasonIndex(parsed);
      }
    }
  } catch {
    /* migración abajo */
  }
  return builtInSeasonIndex();
}

export function persistSeasonIndex(index: SeasonIndex) {
  try {
    localStorage.setItem(SEASON_INDEX_KEY, JSON.stringify(index));
  } catch {
    /* sin espacio */
  }
}

function loadActiveSeasonState(): ChampionshipState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
    if (!raw) return normalizeLoadedState(null);
    return normalizeLoadedState(JSON.parse(raw));
  } catch {
    return normalizeLoadedState(null);
  }
}

export function loadArchiveState(seasonId: string): ChampionshipState | null {
  try {
    const raw = localStorage.getItem(archiveStorageKey(seasonId));
    if (!raw) return null;
    return normalizeLoadedState(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function persistArchiveState(seasonId: string, state: ChampionshipState) {
  try {
    localStorage.setItem(archiveStorageKey(seasonId), JSON.stringify(storedSnapshot(state)));
  } catch {
    /* sin espacio */
  }
}

export function clearArchiveState(seasonId: string) {
  try {
    localStorage.removeItem(archiveStorageKey(seasonId));
  } catch {
    /* noop */
  }
}

export function readViewSeasonId(activeId: string) {
  return sessionStorage.getItem(VIEW_SEASON_KEY) || activeId;
}

export function writeViewSeasonId(id: string) {
  sessionStorage.setItem(VIEW_SEASON_KEY, id);
}

export function readAdminSession() {
  return sessionStorage.getItem(ADMIN_KEY) === "1";
}

export function writeAdminSession(active: boolean) {
  if (active) sessionStorage.setItem(ADMIN_KEY, "1");
  else sessionStorage.removeItem(ADMIN_KEY);
}
