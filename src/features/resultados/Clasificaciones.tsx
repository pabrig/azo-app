import { useChampionship } from "../../app/championship-context";
import { fechaResultsStarted } from "../../domain/scoring";
import { Placa } from "./Placa";
import { Ranking } from "./Ranking";
import { ResultadosToolbar } from "./ResultadosToolbar";

export function Clasificaciones() {
  const api = useChampionship();
  const archive = api.seasonViewMode === "archive";
  const fechasConResultados = api.state.events.filter(fechaResultsStarted);
  const fechaEvents = (archive ? fechasConResultados : api.state.events).map((item) => ({
    id: item.id,
    name: item.name
  }));

  return (
    <div className="clasificaciones-layout min-w-0">
      <ResultadosToolbar
        vista={api.resultadosVista}
        onVista={api.setResultadosVista}
        fechaEvents={fechaEvents}
        activeFechaId={api.state.fecha}
        onSelectFecha={api.setFecha}
        fechaEmptyMessage={
          archive ? "No hay fechas con resultados en este campeonato." : "Todavía no hay fechas cargadas."
        }
      />
      <div className="clasificaciones-layout__body">
        {api.resultadosVista === "general" ? <Ranking /> : <Placa />}
      </div>
    </div>
  );
}