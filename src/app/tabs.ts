import type { TabId } from "../domain/types";

export type AppTabDef = {
  id: TabId;
  label: string;
  shortLabel: string;
  /** Barra inferior móvil: dos líneas legibles. */
  mobileLines?: [string, string];
};

export const APP_TABS: AppTabDef[] = [
  { id: "inscripcion", label: "Inscripción", shortLabel: "Insc." },
  { id: "fechas", label: "Fechas", shortLabel: "Fechas" },
  { id: "carga", label: "Carga", shortLabel: "Carga" },
  {
    id: "placa",
    label: "Clasificación Fecha",
    shortLabel: "Cl. fecha",
    mobileLines: ["Clasificación", "Fecha"]
  },
  {
    id: "ranking",
    label: "Clasificación Final",
    shortLabel: "Cl. final",
    mobileLines: ["Clasificación", "Final"]
  }
];

/** Solo consulta de clasificaciones en temporadas archivadas. */
export const ARCHIVE_APP_TABS: AppTabDef[] = [
  {
    id: "ranking",
    label: "Campeonato",
    shortLabel: "General",
    mobileLines: ["Campeonato", "general"]
  },
  {
    id: "placa",
    label: "Por fecha",
    shortLabel: "Fecha",
    mobileLines: ["Resultados", "por fecha"]
  }
];

const ARCHIVE_TAB_SET = new Set(ARCHIVE_APP_TABS.map((item) => item.id));

export function isArchiveTab(tab: TabId) {
  return ARCHIVE_TAB_SET.has(tab);
}