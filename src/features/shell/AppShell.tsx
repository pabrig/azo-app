import { useEffect } from "react";
import { useChampionship } from "../../app/championship-context";
import { isDevHost } from "../../app/dev-host";
import { ARCHIVE_APP_TABS, APP_TABS, isArchiveTab } from "../../app/tabs";
import { CanalOficial } from "../canal/CanalOficial";
import { downloadDoc } from "../../data/download-doc";
import { currentEvent } from "../../domain/model";
import { fechaResultsStarted } from "../../domain/scoring";
import { FechaBriefCard } from "../fecha/FechaBriefCard";
import { Carga } from "../carga/Carga";
import { Fechas } from "../fechas/Fechas";
import { Inscripcion } from "../inscripcion/Inscripcion";
import { Placa } from "../resultados/Placa";
import { Ranking } from "../resultados/Ranking";
import { resolveSeasonViewMode } from "../../ui/SeasonControls";
import { AppShellView } from "./AppShell.view";
import { useConfirm } from "../../ui/confirm";

export function AppShell() {
  const api = useChampionship();
  const confirm = useConfirm();
  const event = currentEvent(api.state);
  const archive = api.seasonViewMode === "archive";
  const navTabs = archive ? ARCHIVE_APP_TABS : APP_TABS;
  const fechasConResultados = api.state.events.filter(fechaResultsStarted);
  const firstResultFechaId = fechasConResultados[0]?.id ?? "";

  const nextSeason = api.seasonIndex.seasons.find(
    (item) => Number.parseInt(item.id, 10) > Number.parseInt(api.seasonIndex.activeId, 10)
  );
  const canStartNextSeason = Boolean(
    nextSeason && resolveSeasonViewMode(api.seasonIndex, nextSeason.id) === "upcoming"
  );

  const { tab, setTab, setFecha, state } = api;

  useEffect(() => {
    if (!archive) return;
    if (!isArchiveTab(tab)) setTab("ranking");
  }, [archive, tab, setTab]);

  useEffect(() => {
    if (!archive || tab !== "placa" || !firstResultFechaId) return;
    if (fechasConResultados.some((item) => item.id === state.fecha)) return;
    setFecha(firstResultFechaId);
  }, [archive, tab, state.fecha, firstResultFechaId, fechasConResultados, setFecha]);

  async function onCloseSeasonAndStartNext() {
    if (!nextSeason) return;
    const ok = await confirm({
      title: `Iniciar ${nextSeason.label}`,
      message: `Se archiva ${api.seasonIndex.seasons.find((item) => item.id === api.seasonIndex.activeId)?.label || "la temporada actual"} (solo consulta) y se abre ${nextSeason.label} con fechas e inscripciones nuevas. ¿Continuar?`,
      confirmLabel: "Archivar e iniciar",
      danger: true
    });
    if (!ok) return;
    await api.closeSeasonAndStartNext();
  }

  const showFechaBar = archive ? api.tab === "placa" : api.tab !== "ranking";
  const fechaBarEvents =
    api.tab === "placa"
      ? (archive ? fechasConResultados : api.state.events)
      : archive
        ? fechasConResultados
        : api.state.events;

  return (
    <AppShellView
      sync={api.sync}
      toast={api.toast}
      tab={api.tab}
      navTabs={navTabs}
      showFechaBar={showFechaBar}
      events={fechaBarEvents.map((item) => ({ id: item.id, name: item.name }))}
      activeFechaId={api.state.fecha}
      onSelectFecha={api.setFecha}
      fechaBarEmptyMessage={
        archive ? "No hay fechas con resultados publicados en este campeonato." : undefined
      }
      showSync={isDevHost()}
      showLogout={api.isAdmin && !archive}
      onLogout={api.logoutCommission}
      seasonIndex={api.seasonIndex}
      viewSeasonId={api.viewSeasonId}
      seasonViewMode={api.seasonViewMode}
      isAdmin={api.isAdmin}
      onSwitchSeason={api.switchSeason}
      onBackToActiveSeason={() => api.switchSeason(api.seasonIndex.activeId)}
      onCloseSeasonAndStartNext={canStartNextSeason ? onCloseSeasonAndStartNext : undefined}
      onTab={api.setTab}
      canal={archive ? null : <CanalOficial />}
      fechaBrief={
        archive || api.tab === "ranking" ? null : (
          <FechaBriefCard
            event={event}
            onDownload={(kind) => {
              const doc = event?.[kind];
              if (!downloadDoc(doc, kind === "ar" ? "AR.pdf" : "IR.pdf")) {
                api.showToast("No hay archivo cargado");
              }
            }}
          />
        )
      }
    >
      {archive ? (
        <>
          {api.tab === "placa" ? <Placa /> : null}
          {api.tab === "ranking" ? <Ranking /> : null}
        </>
      ) : (
        <>
          {api.tab === "inscripcion" ? <Inscripcion /> : null}
          {api.tab === "fechas" ? <Fechas /> : null}
          {api.tab === "carga" ? <Carga /> : null}
          {api.tab === "placa" ? <Placa /> : null}
          {api.tab === "ranking" ? <Ranking /> : null}
        </>
      )}
    </AppShellView>
  );
}