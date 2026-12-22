import type { TabId } from "../domain/types";

export type AppTabDef = {
  id: TabId;
  label: string;
  shortLabel: string;
  mobileLines?: [string, string];
  /** En móvil usa una sola línea (mejor con 3–4 ítems). */
  mobileSingleLine?: boolean;
};

export const COMPETITOR_APP_TABS: AppTabDef[] = [
  {
    id: "inscripcion",
    label: "Inscripción",
    shortLabel: "Inscribirme",
    mobileSingleLine: true
  },
  {
    id: "clasificaciones",
    label: "Resultados",
    shortLabel: "Resultados",
    mobileSingleLine: true
  },
  {
    id: "carga",
    label: "Comisión",
    shortLabel: "Comisión",
    mobileSingleLine: true
  }
];

export const ADMIN_APP_TABS: AppTabDef[] = [
  COMPETITOR_APP_TABS[0],
  COMPETITOR_APP_TABS[1],
  {
    id: "fechas",
    label: "Calendario",
    shortLabel: "Fechas",
    mobileSingleLine: true
  },
  {
    id: "carga",
    label: "Comisión",
    shortLabel: "Comisión",
    mobileSingleLine: true
  }
];

export const APP_TABS: AppTabDef[] = ADMIN_APP_TABS;

export const ARCHIVE_APP_TABS: AppTabDef[] = [
  {
    id: "clasificaciones",
    label: "Resultados",
    shortLabel: "Resultados",
    mobileSingleLine: true
  }
];

const ARCHIVE_TAB_SET = new Set(ARCHIVE_APP_TABS.map((item) => item.id));

export function isArchiveTab(tab: TabId) {
  return ARCHIVE_TAB_SET.has(tab);
}

export function navTabsForUser(isAdmin: boolean, archive: boolean) {
  if (archive) return ARCHIVE_APP_TABS;
  return isAdmin ? ADMIN_APP_TABS : COMPETITOR_APP_TABS;
}

const LEGACY_TAB_MAP: Partial<Record<string, TabId>> = {
  placa: "clasificaciones",
  ranking: "clasificaciones"
};

export function normalizeTabId(tab: string | null | undefined, fallback: TabId = "inscripcion"): TabId {
  if (!tab) return fallback;
  if (tab === "clasificaciones" || tab === "inscripcion" || tab === "fechas" || tab === "carga") {
    return tab;
  }
  return LEGACY_TAB_MAP[tab] ?? fallback;
}