import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CHAMP_ID, config } from "../config";
import { createCloudSync, type CloudSync } from "../data/appwrite-sync";
import {
  clearArchiveState,
  clearCompetitorSailorId,
  loadArchiveState,
  loadLocalState,
  loadSeasonIndex,
  persistArchiveState,
  persistLocal,
  persistSeasonIndex,
  readAdminSession,
  readViewSeasonId,
  writeAdminSession,
  writeCompetitorSailorId,
  writeViewSeasonId
} from "../data/local-store";
import { fetchChampionshipRow, pushChampionshipRow } from "../data/season-cloud";
import { hasCloudChampionship, mergeRemote } from "../domain/cloud";
import { boatClasses, currentEvent, isFechaRegistrationClosed } from "../domain/model";
import {
  addRace,
  deleteBoatClass,
  deleteFecha,
  registerSailor,
  removeRace,
  removeSailor,
  removeSailorFromFecha,
  saveBoatClass,
  saveFecha,
  saveWhatsapp,
  selectClassFilter,
  selectFecha,
  setDiscardsAllowed as applyDiscardsAllowed,
  updateSailor as applySailorUpdate,
  updateScore
} from "../domain/mutations";
import {
  cloudRowForArchive,
  closeSeasonAndOpen,
  defaultSeasonState,
  previewUpcomingSeasonState,
  seasonHasArchive,
  seasonLabel,
  type SeasonIndex
} from "../domain/seasons";
import type {
  ChampionshipState,
  ClassSaveInput,
  FechaSaveInput,
  RegisterInput,
  SailorSaveInput,
  ResultadosVista,
  TabId
} from "../domain/types";
import { toastFail, toastOk } from "../ui/commission-messages";
import { resolveSeasonViewMode, type SeasonViewMode } from "../ui/SeasonControls";
import {
  ChampionshipContext,
  type ChampionshipContextValue,
  type SyncStatus,
  type ToastState
} from "./championship-context";

function initialViewState(index: SeasonIndex, viewSeasonId: string): ChampionshipState {
  if (viewSeasonId === index.activeId) return loadLocalState();
  if (resolveSeasonViewMode(index, viewSeasonId) === "upcoming") {
    const year = Number.parseInt(viewSeasonId, 10);
    return previewUpcomingSeasonState(Number.isFinite(year) ? year : new Date().getFullYear() + 1);
  }
  const cached = loadArchiveState(viewSeasonId);
  if (cached) return cached;
  const year = Number.parseInt(viewSeasonId, 10);
  return defaultSeasonState(Number.isFinite(year) ? year : new Date().getFullYear() + 1);
}

export function ChampionshipProvider({ children }: { children: ReactNode }) {
  const seasonIndexRef = useRef(loadSeasonIndex());
  const [seasonIndex, setSeasonIndex] = useState(seasonIndexRef.current);
  const [viewSeasonId, setViewSeasonId] = useState(() => {
    const index = seasonIndexRef.current;
    const view = readViewSeasonId(index.activeId);
    const viewYear = Number.parseInt(view, 10);
    const activeYear = Number.parseInt(index.activeId, 10);
    if (
      view !== index.activeId &&
      !seasonHasArchive(index, view) &&
      Number.isFinite(viewYear) &&
      Number.isFinite(activeYear) &&
      viewYear > activeYear
    ) {
      return index.activeId;
    }
    return view;
  });
  const viewSeasonRef = useRef(viewSeasonId);
  const [state, setState] = useState<ChampionshipState>(() => initialViewState(seasonIndexRef.current, viewSeasonId));
  const [isAdmin, setIsAdmin] = useState(() => readAdminSession());
  const [tab, setTab] = useState<TabId>("inscripcion");
  const [resultadosVista, setResultadosVista] = useState<"general" | "fecha">("general");
  const [sync, setSync] = useState<SyncStatus>({ mode: "local", label: "Local" });
  const [toast, setToast] = useState<ToastState>({ text: "Listo", visible: false });
  const [whatsappFocus, setWhatsappFocus] = useState(0);
  const [seasonLoading, setSeasonLoading] = useState(false);
  const stateRef = useRef(state);
  const syncRef = useRef<CloudSync | null>(null);
  const toastTimer = useRef(0);
  stateRef.current = state;
  viewSeasonRef.current = viewSeasonId;
  seasonIndexRef.current = seasonIndex;

  const seasonViewMode: SeasonViewMode = resolveSeasonViewMode(seasonIndex, viewSeasonId);
  const isSeasonReadOnly = seasonViewMode !== "active";

  function showToast(message: string) {
    setToast({ text: message, visible: true });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToast((current) => ({ ...current, visible: false }));
    }, 2200);
  }

  function guardMutation() {
    if (!isSeasonReadOnly) return true;
    showToast("Temporada en solo consulta: volvé a la temporada en curso para editar");
    return false;
  }

  function commit(next: ChampionshipState, cloud = true) {
    if (isSeasonReadOnly) return;
    stateRef.current = next;
    setState(next);
    const error = persistLocal(next);
    if (error) showToast(error);
    if (cloud) syncRef.current?.schedule();
  }

  function applyState(next: ChampionshipState) {
    if (viewSeasonRef.current !== seasonIndexRef.current.activeId) return;
    syncRef.current?.markApplying(true);
    try {
      stateRef.current = next;
      setState(next);
      const error = persistLocal(next);
      if (error) showToast(error);
    } finally {
      syncRef.current?.markApplying(false);
    }
  }

  function applyRemote(row: unknown) {
    if (viewSeasonRef.current !== seasonIndexRef.current.activeId) return;
    if (!hasCloudChampionship(row)) return;
    try {
      applyState(mergeRemote(stateRef.current, row));
    } catch (error) {
      console.warn(error);
    }
  }

  useEffect(() => {
    persistSeasonIndex(seasonIndexRef.current);
  }, []);

  useEffect(() => {
    if (viewSeasonId === seasonIndex.activeId) return;
    if (loadArchiveState(viewSeasonId)) return;
    const rowId =
      seasonIndex.archivedCloudRows[viewSeasonId] ||
      (seasonHasArchive(seasonIndex, viewSeasonId) ? cloudRowForArchive(viewSeasonId) : null);
    if (!rowId) return;
    let cancelled = false;
    setSeasonLoading(true);
    void fetchChampionshipRow(rowId)
      .then((remote) => {
        if (cancelled || !remote) return;
        persistArchiveState(viewSeasonId, remote);
        stateRef.current = remote;
        setState(remote);
      })
      .catch((error) => console.warn(error))
      .finally(() => {
        if (!cancelled) setSeasonLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [viewSeasonId, seasonIndex]);

  useEffect(() => {
    const cloud = createCloudSync({
      getState: () => stateRef.current,
      applyRemote,
      applyState,
      onStatus: (mode, label) => setSync({ mode, label }),
      canPush: () => viewSeasonRef.current === seasonIndexRef.current.activeId
    });
    syncRef.current = cloud;
    void cloud.init();
    const onOnline = () => {
      if (viewSeasonRef.current !== seasonIndexRef.current.activeId) return;
      showToast("Red disponible: sincronizando…");
      if (cloud.isReady()) void cloud.push();
      else void cloud.init();
    };
    const onOffline = () => setSync({ mode: "error", label: "Sin señal" });
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      cloud.dispose();
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function switchSeason(id: string) {
    if (id === viewSeasonId) return;
    writeViewSeasonId(id);
    setViewSeasonId(id);
    if (resolveSeasonViewMode(seasonIndex, id) === "archive") {
      setTab("clasificaciones");
      setResultadosVista("general");
    }
    if (id === seasonIndex.activeId) {
      const active = loadLocalState();
      stateRef.current = active;
      setState(active);
      return;
    }
    const mode = resolveSeasonViewMode(seasonIndex, id);
    if (mode === "upcoming") {
      clearArchiveState(id);
      const year = Number.parseInt(id, 10);
      const placeholder = previewUpcomingSeasonState(Number.isFinite(year) ? year : new Date().getFullYear() + 1);
      stateRef.current = placeholder;
      setState(placeholder);
      return;
    }
    const cached = loadArchiveState(id);
    if (cached) {
      stateRef.current = cached;
      setState(cached);
      return;
    }
    if (mode === "archive") {
      const rowId = seasonIndex.archivedCloudRows[id] || cloudRowForArchive(id);
      setSeasonLoading(true);
      try {
        const remote = await fetchChampionshipRow(rowId);
        if (remote) {
          persistArchiveState(id, remote);
          stateRef.current = remote;
          setState(remote);
          return;
        }
        showToast("No encontramos el archivo de esa temporada todavía");
      } catch {
        showToast("No se pudo cargar el archivo de la temporada");
      } finally {
        setSeasonLoading(false);
      }
      const fallback = loadLocalState();
      stateRef.current = fallback;
      setState(fallback);
      return;
    }
    const year = Number.parseInt(id, 10);
    const placeholder = defaultSeasonState(Number.isFinite(year) ? year : new Date().getFullYear() + 1);
    stateRef.current = placeholder;
    setState(placeholder);
  }

  async function closeSeasonAndStartNext() {
    if (!isAdmin) {
      showToast("PIN de comisión requerido");
      return;
    }
    const closingId = seasonIndex.activeId;
    const nextSeason = seasonIndex.seasons.find((item) => item.id > closingId);
    if (!nextSeason) {
      showToast("No hay otra temporada configurada");
      return;
    }
    const snapshot = loadLocalState();
    persistArchiveState(closingId, snapshot);
    try {
      await pushChampionshipRow(cloudRowForArchive(closingId), snapshot);
    } catch (error) {
      console.warn(error);
      showToast("Archivo guardado en el celular; la nube puede actualizarse más tarde");
    }
    const { index: nextIndex, nextState } = closeSeasonAndOpen(
      seasonIndex,
      closingId,
      nextSeason.id,
      snapshot.seasonEpoch ?? 0
    );
    clearCompetitorSailorId();
    clearArchiveState(nextSeason.id);
    persistSeasonIndex(nextIndex);
    seasonIndexRef.current = nextIndex;
    writeViewSeasonId(nextSeason.id);
    setViewSeasonId(nextSeason.id);
    setSeasonIndex(nextIndex);
    stateRef.current = nextState;
    setState(nextState);
    const storageError = persistLocal(nextState);
    if (storageError) showToast(storageError);
    syncRef.current?.markApplying(true);
    try {
      await pushChampionshipRow(CHAMP_ID, nextState);
    } catch (error) {
      console.warn(error);
      showToast(toastFail("resetear la nube; recargá y probá de nuevo"));
    } finally {
      syncRef.current?.markApplying(false);
    }
    showToast(
      toastOk(
        `${seasonLabel(nextIndex, nextSeason.id)} activo. ${seasonLabel(nextIndex, closingId)} quedó archivado para consulta.`
      )
    );
  }

  const value = useMemo<ChampionshipContextValue>(() => {
    return {
      state,
      sync,
      isAdmin,
      seasonIndex,
      viewSeasonId,
      seasonViewMode,
      isSeasonReadOnly,
      tab,
      resultadosVista,
      toast,
      whatsappFocus,
      showToast,
      setTab,
      setResultadosVista(vista: ResultadosVista) {
        setResultadosVista(vista);
      },
      setFecha(id: string) {
        const next = selectFecha(stateRef.current, id);
        stateRef.current = next;
        setState(next);
        if (!isSeasonReadOnly) persistLocal(next);
      },
      setClassFilter(className: string) {
        const next = selectClassFilter(stateRef.current, className);
        stateRef.current = next;
        setState(next);
        if (!isSeasonReadOnly) persistLocal(next);
      },
      switchSeason,
      closeSeasonAndStartNext,
      registerSailor(input: RegisterInput) {
        if (!guardMutation()) return;
        if (!currentEvent(stateRef.current)) {
          showToast("No hay fechas creadas");
          return;
        }
        const targetFecha = stateRef.current.events.find((event) => event.id === input.fecha);
        if (!isAdmin && targetFecha && isFechaRegistrationClosed(targetFecha)) {
          showToast("Inscripción cerrada: esa fecha ya se disputó");
          return;
        }
        const result = registerSailor(stateRef.current, input);
        commit(result.state);
        if (!isAdmin && result.sailorId) {
          writeCompetitorSailorId(viewSeasonRef.current, result.sailorId);
        }
        showToast(result.toast);
      },
      updateSailor(input: SailorSaveInput) {
        if (!isAdmin) {
          showToast("PIN de comisión requerido");
          setTab("carga");
          return false;
        }
        if (!guardMutation()) return false;
        const result = applySailorUpdate(stateRef.current, input);
        if (!result.state) {
          showToast(toastFail(result.error || "guardar el inscripto"));
          return false;
        }
        commit(result.state);
        showToast(toastOk("inscripto actualizado"));
        return true;
      },
      deleteSailor(id: string) {
        if (!isAdmin) {
          showToast("PIN de comisión requerido");
          setTab("carga");
          return;
        }
        if (!guardMutation()) return;
        commit(removeSailor(stateRef.current, id));
        showToast(toastOk("inscripto eliminado del campeonato"));
      },
      removeSailorFromFecha(id: string, fechaId: string) {
        if (!isAdmin) {
          showToast("PIN de comisión requerido");
          return;
        }
        if (!guardMutation()) return;
        const result = removeSailorFromFecha(stateRef.current, id, fechaId);
        commit(result.state);
        showToast(
          toastOk(result.removed ? "inscripto eliminado del campeonato" : "inscripto quitado de esta fecha")
        );
      },
      unlockAdmin(pin: string) {
        if (pin.trim() !== config.adminPin) {
          showToast("PIN incorrecto");
          return false;
        }
        writeAdminSession(true);
        setIsAdmin(true);
        showToast("Comisión desbloqueada");
        return true;
      },
      addRace() {
        if (!guardMutation()) return;
        commit(addRace(stateRef.current));
      },
      removeRace() {
        if (!guardMutation()) return;
        commit(removeRace(stateRef.current));
      },
      setDiscardsAllowed(count: number) {
        if (!guardMutation()) return;
        commit(applyDiscardsAllowed(stateRef.current, count));
      },
      updateScore(sailorId: string, raceIdx: number, score: string) {
        if (!guardMutation()) return false;
        const event = stateRef.current.events.find((item) => item.id === stateRef.current.fecha);
        if (!event) {
          showToast(toastFail("encontrar la fecha activa"));
          return false;
        }
        commit(updateScore(stateRef.current, sailorId, raceIdx, score));
        showToast(toastOk(`resultado de R${raceIdx + 1} guardado`));
        return true;
      },
      saveFecha(input: FechaSaveInput) {
        if (!isAdmin) {
          showToast("PIN de comisión requerido");
          return false;
        }
        if (!guardMutation()) return false;
        const result = saveFecha(stateRef.current, input);
        if (!result.state) {
          showToast(toastFail(result.error || "guardar la fecha"));
          return false;
        }
        commit(result.state);
        showToast(toastOk(input.id ? "fecha actualizada" : "fecha creada"));
        return true;
      },
      deleteFecha(id: string) {
        if (!isAdmin) return false;
        if (!guardMutation()) return false;
        const current = stateRef.current;
        if (current.events.length <= 1) {
          showToast(toastFail("eliminar la única fecha del calendario"));
          return false;
        }
        if (!current.events.some((event) => event.id === id)) {
          showToast(toastFail("encontrar esa fecha (actualizá la pantalla)"));
          return false;
        }
        const next = deleteFecha(current, id);
        if (!next) {
          showToast(toastFail("eliminar la fecha"));
          return false;
        }
        commit(next);
        showToast(toastOk("fecha eliminada"));
        return true;
      },
      saveWhatsapp(url: string) {
        if (!isAdmin) {
          showToast("PIN de comisión requerido");
          return false;
        }
        if (!guardMutation()) return false;
        const result = saveWhatsapp(stateRef.current, url);
        if (!result.state) {
          showToast(toastFail(result.error || "publicar el canal de WhatsApp"));
          return false;
        }
        commit(result.state);
        showToast(toastOk("canal de WhatsApp actualizado"));
        return true;
      },
      saveBoatClass(input: ClassSaveInput) {
        if (!isAdmin) {
          showToast("PIN de comisión requerido");
          return false;
        }
        if (!guardMutation()) return false;
        const result = saveBoatClass(stateRef.current, input);
        if (!result.state) {
          showToast(toastFail(result.error || "guardar la clase"));
          return false;
        }
        commit(result.state);
        showToast(toastOk(input.original ? "clase actualizada" : "clase creada"));
        return true;
      },
      deleteBoatClass(name: string) {
        if (!isAdmin) return false;
        if (!guardMutation()) return false;
        const current = stateRef.current;
        if (boatClasses(current).length <= 1) {
          showToast(toastFail("eliminar la única clase del campeonato"));
          return false;
        }
        if (!boatClasses(current).some((item) => item.name === name)) {
          showToast(toastFail("encontrar esa clase"));
          return false;
        }
        const next = deleteBoatClass(current, name);
        if (!next) {
          showToast(toastFail("eliminar la clase"));
          return false;
        }
        commit(next);
        showToast(toastOk("clase eliminada"));
        return true;
      },
      logoutCommission() {
        writeAdminSession(false);
        setIsAdmin(false);
        showToast("Sesión de comisión cerrada");
      },
      requestWhatsappFocus() {
        if (!isAdmin) {
          showToast("PIN de comisión requerido");
          setTab("carga");
          return;
        }
        if (!guardMutation()) return;
        setWhatsappFocus((current) => current + 1);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isAdmin,
    state,
    sync,
    tab,
    resultadosVista,
    toast,
    whatsappFocus,
    seasonIndex,
    viewSeasonId,
    seasonViewMode,
    isSeasonReadOnly
  ]);

  return (
    <ChampionshipContext.Provider value={value}>
      {seasonLoading ? (
        <div className="pointer-events-none fixed inset-x-0 top-[var(--header-min-h)] z-40 flex justify-center px-3 pt-2">
          <p className="rounded-full bg-sea-800/95 border border-white/10 px-3 py-1 text-[10px] text-slate-300 shadow-lg">
            Cargando temporada…
          </p>
        </div>
      ) : null}
      {children}
    </ChampionshipContext.Provider>
  );
}