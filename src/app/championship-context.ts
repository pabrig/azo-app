import { createContext, useContext } from "react";
import type { SeasonIndex } from "../domain/seasons";
import type { ResultadosVista, SyncMode, TabId } from "../domain/types";
import type {
  ChampionshipState,
  ClassSaveInput,
  FechaSaveInput,
  RegisterInput,
  SailorSaveInput
} from "../domain/types";
import type { SeasonViewMode } from "../ui/SeasonControls";

export type SyncStatus = { mode: SyncMode; label: string };

export type ToastState = { text: string; visible: boolean };

export type ChampionshipContextValue = {
  state: ChampionshipState;
  sync: SyncStatus;
  isAdmin: boolean;
  seasonIndex: SeasonIndex;
  viewSeasonId: string;
  seasonViewMode: SeasonViewMode;
  isSeasonReadOnly: boolean;
  tab: TabId;
  resultadosVista: ResultadosVista;
  toast: ToastState;
  showToast: (message: string) => void;
  setTab: (tab: TabId) => void;
  setResultadosVista: (vista: ResultadosVista) => void;
  setFecha: (id: string) => void;
  setClassFilter: (className: string) => void;
  switchSeason: (id: string) => void;
  closeSeasonAndStartNext: () => Promise<void>;
  registerSailor: (input: RegisterInput) => void;
  updateSailor: (input: SailorSaveInput) => boolean;
  deleteSailor: (id: string) => void;
  removeSailorFromFecha: (id: string, fechaId: string) => void;
  unlockAdmin: (pin: string) => boolean;
  addRace: () => void;
  removeRace: () => void;
  setDiscardsAllowed: (count: number) => void;
  updateScore: (sailorId: string, raceIdx: number, value: string) => boolean;
  saveFecha: (input: FechaSaveInput) => boolean;
  deleteFecha: (id: string) => boolean;
  saveWhatsapp: (url: string) => boolean;
  saveBoatClass: (input: ClassSaveInput) => boolean;
  deleteBoatClass: (name: string) => boolean;
  logoutCommission: () => void;
  requestWhatsappFocus: () => void;
  whatsappFocus: number;
};

export const ChampionshipContext = createContext<ChampionshipContextValue | null>(null);

export function useChampionship() {
  const value = useContext(ChampionshipContext);
  if (!value) throw new Error("useChampionship tiene que usarse dentro del campeonato");
  return value;
}