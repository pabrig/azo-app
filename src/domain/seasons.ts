import {
  defaultState,
  makeFecha,
  migrateEvents,
  normalizeLoadedState,
  SEED_FECHA_ID,
  upcomingFechaId
} from "./model";
import type { ChampionshipState } from "./types";

export type SeasonRecord = {
  id: string;
  label: string;
};

export type SeasonIndex = {
  activeId: string;
  seasons: SeasonRecord[];
  /** Temporadas cerradas: id → fila Appwrite (p. ej. 2026 → season-2026). */
  archivedCloudRows: Record<string, string>;
};

export const SEASON_INDEX_KEY = "cna_vela_seasons_v1";

export function archiveStorageKey(seasonId: string) {
  return `cna_vela_archive_${seasonId}`;
}

export function cloudRowForArchive(seasonId: string) {
  return `season-${seasonId}`;
}

export function builtInSeasonIndex(): SeasonIndex {
  return {
    activeId: "2026",
    seasons: [
      { id: "2026", label: "Campeonato 2026" },
      { id: "2027", label: "Campeonato 2027" }
    ],
    archivedCloudRows: {}
  };
}

export function seasonLabel(index: SeasonIndex, id: string) {
  return index.seasons.find((item) => item.id === id)?.label || `Temporada ${id}`;
}

export function isSeasonArchived(index: SeasonIndex, id: string) {
  return id !== index.activeId;
}

export function seasonHasArchive(index: SeasonIndex, id: string) {
  if (id === index.activeId) return true;
  return Boolean(index.archivedCloudRows[id]);
}

export function inferSeasonIdFromState(state: ChampionshipState): string | null {
  const years = state.events
    .map((event) => event.date?.slice(0, 4))
    .filter((year) => /^\d{4}$/.test(year));
  if (!years.length) return null;
  years.sort();
  return years[years.length - 1];
}

/** Vista previa de una temporada futura (aún no iniciada): sin fechas ni inscriptos. */
export function previewUpcomingSeasonState(_year: number): ChampionshipState {
  const base = defaultState();
  return normalizeLoadedState({
    ...base,
    sailors: [],
    removedSailors: [],
    removedFechas: [],
    events: [],
    fecha: "",
    classFilter: "ALL"
  });
}

export function defaultSeasonState(year: number): ChampionshipState {
  const events = migrateEvents([
    makeFecha({
      id: SEED_FECHA_ID,
      name: "Fecha 1",
      date: `${year}-10-03`,
      time: "12:00",
      avisos: ""
    })
  ]);
  const base = defaultState();
  return normalizeLoadedState({
    ...base,
    sailors: [],
    removedSailors: [],
    removedFechas: [],
    events,
    fecha: upcomingFechaId(events),
    classFilter: "ALL"
  });
}

export function closeSeasonAndOpen(
  index: SeasonIndex,
  closingId: string,
  openingId: string,
  closingEpoch = 0
): { index: SeasonIndex; nextState: ChampionshipState } {
  const year = Number.parseInt(openingId, 10) || new Date().getFullYear();
  const nextEpoch = (closingEpoch ?? 0) + 1;
  const nextIndex: SeasonIndex = {
    ...index,
    activeId: openingId,
    archivedCloudRows: {
      ...index.archivedCloudRows,
      [closingId]: cloudRowForArchive(closingId)
    }
  };
  return {
    index: nextIndex,
    nextState: { ...defaultSeasonState(year), seasonEpoch: nextEpoch }
  };
}