import { normalizeLoadedState } from "../domain/model";
import { storedSnapshot } from "../domain/mutations";
import {
  archiveStorageKey,
  builtInSeasonIndex,
  inferSeasonIdFromState,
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

export function loadSeasonIndex(): SeasonIndex {
  try {
    const raw = localStorage.getItem(SEASON_INDEX_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SeasonIndex;
      if (parsed.activeId && Array.isArray(parsed.seasons) && parsed.seasons.length) {
        return {
          activeId: parsed.activeId,
          seasons: parsed.seasons,
          archivedCloudRows:
            parsed.archivedCloudRows && typeof parsed.archivedCloudRows === "object"
              ? parsed.archivedCloudRows
              : {}
        };
      }
    }
  } catch {
    /* migración abajo */
  }
  const index = builtInSeasonIndex();
  const active = inferSeasonIdFromState(loadActiveSeasonState()) || index.activeId;
  return { ...index, activeId: active };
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
