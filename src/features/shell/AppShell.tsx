import { useEffect } from "react";
import { useChampionship } from "../../app/championship-context";
import { isDevHost } from "../../app/dev-host";
import { isArchiveTab, navTabsForUser } from "../../app/tabs";
import { CanalOficial } from "../canal/CanalOficial";
import { downloadDoc } from "../../data/download-doc";
import { currentEvent } from "../../domain/model";
import { fechaResultsStarted } from "../../domain/scoring";
import { FechaBriefCard } from "../fecha/FechaBriefCard";
import { Carga } from "../carga/Carga";
import { Fechas } from "../fechas/Fechas";
import { Inscripcion } from "../inscripcion/Inscripcion";
import { Clasificaciones } from "../resultados/Clasificaciones";
import { resolveSeasonViewMode } from "../../ui/SeasonControls";
import { AppShellView } from "./AppShell.view";
import { useConfirm } from "../../ui/confirm";

export function AppShell() {
  const api = useChampionship();
  const confirm = useConfirm();
  const event = currentEvent(api.state);
  const archive = api.seasonViewMode === "archive";
  const navTabs = navTabsForUser(api.isAdmin, archive);
  const fechasConResultados = api.state.events.filter(fechaResultsStarted);
  const firstResultFechaId = fechasConResultados[0]?.id ?? "";

  const nextSeason = api.seasonIndex.seasons.find(
    (item) => Number.parseInt(item.id, 10) > Number.parseInt(api.seasonIndex.activeId, 10)
  );
  const canStartNextSeason = Boolean(
    nextSeason && resolveSeasonViewMode(api.seasonIndex, nextSeason.id) === "upcoming"
  );

  const { tab, setTab, setFecha, setResultadosVista, resultadosVista, state, isAdmin } = api;

  useEffect(() => {
    if (!archive) return;
    if (!isArchiveTab(tab)) {
      setTab("clasificaciones");
      setResultadosVista("general");
    }
  }, [archive, tab, setTab, setResultadosVista]);

  useEffect(() => {
    const vistaFecha = archive || resultadosVista === "fecha";
    if (tab !== "clasificaciones" || !vistaFecha || !firstResultFechaId) return;
    if (fechasConResultados.some((item) => item.id === state.fecha)) return;
    setFecha(firstResultFechaId);
  }, [archive, tab, resultadosVista, state.fecha, firstResultFechaId, fechasConResultados, setFecha]);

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

  const showCanal = !archive && tab === "inscripcion";
  const showFechaBrief = !archive && tab === "inscripcion";

  return (
    <AppShellView
      sync={api.sync}
      toast={api.toast}
      tab={tab}
      navTabs={navTabs}
      showFechaBar={false}
      events={[]}
      activeFechaId={api.state.fecha}
      onSelectFecha={api.setFecha}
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
      onTab={(next) => {
        if (!navTabs.some((item) => item.id === next)) return;
        setTab(next);
      }}
      canal={showCanal ? <CanalOficial /> : null}
      fechaBrief={
        showFechaBrief ? (
          <FechaBriefCard
            event={event}
            onDownload={(kind) => {
              const doc = event?.[kind];
              if (!downloadDoc(doc, kind === "ar" ? "AR.pdf" : "IR.pdf")) {
                api.showToast("No hay archivo cargado");
              }
            }}
          />
        ) : null
      }
    >
      {tab === "inscripcion" ? <Inscripcion /> : null}
      {tab === "clasificaciones" ? <Clasificaciones /> : null}
      {tab === "fechas" && isAdmin && !archive ? <Fechas /> : null}
      {tab === "carga" && !archive ? <Carga /> : null}
    </AppShellView>
  );
}