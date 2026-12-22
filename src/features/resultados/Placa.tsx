import { useChampionship } from "../../app/championship-context";
import { classNamesWithInscripcion, currentEvent, formatDay, resultsClassFilter } from "../../domain/model";
import {
  fechaResultsStarted,
  formatRaceDiscardSummary,
  placaCellText,
  placaColumns,
  raceIndexesWithResults,
  rankedForFecha
} from "../../domain/scoring";
import { ResultadosView } from "./Resultados.view";

export function Placa() {
  const api = useChampionship();
  const archive = api.seasonViewMode === "archive";
  const upcomingEmpty = api.seasonViewMode === "upcoming" && !api.state.sailors.length;
  const event = currentEvent(api.state);
  const fechaKey = event?.id ?? null;
  const filter = resultsClassFilter(api.state, fechaKey);
  const classFilterNames = classNamesWithInscripcion(api.state, fechaKey);
  const scope = { ...api.state, classFilter: filter };
  const classLabel = event ? `${filter} · ${formatDay(event.date)} ${event.time}` : filter;
  const activeRaceIndexes = event ? raceIndexesWithResults(event) : [];
  const started = Boolean(event && fechaResultsStarted(event));
  const rows =
    started && event
      ? rankedForFecha(scope, event.id).map((sailor, index) => ({
          id: sailor.id,
          position: index + 1,
          sailNumber: sailor.sailNumber,
          name: sailor.name,
          boatClass: sailor.boatClass,
          cells: activeRaceIndexes.map((raceIndex) => placaCellText(sailor, raceIndex)),
          net: sailor.net
        }))
      : [];

  return (
    <ResultadosView
      title={event ? (archive ? event.name : `Clasificación Fecha · ${event.name}`) : "Sin fechas"}
      titleLine1={archive ? "Resultados" : "Clasificación"}
      titleLine2={event ? (archive ? event.name : `Fecha · ${event.name}`) : "Fecha"}
      classLabel={upcomingEmpty ? "Sin inscriptos" : classLabel}
      tableEmptyLabel={
        upcomingEmpty
          ? `El Campeonato ${api.viewSeasonId} todavía no tiene fechas con inscriptos.`
          : undefined
      }
      year={api.viewSeasonId}
      stamp={new Date().toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}
      columns={started && event ? placaColumns(event) : []}
      legendScope="fecha"
      archive={archive}
      note={
        archive
          ? event && !started
            ? <p>No hay resultados publicados para esta fecha.</p>
            : undefined
          : event && !started
            ? (
                <p>
                  Todavía no hay resultados para esta fecha. Aparecerán cuando la comisión empiece la carga en la pestaña
                  Carga.
                </p>
              )
            : event
              ? (
                  <p>
                    {formatRaceDiscardSummary(event).line}. Solo se listan regatas con al menos un resultado cargado.
                  </p>
                )
              : undefined
      }
      rows={rows}
      classNames={classFilterNames}
      classFilter={filter}
      onClassFilter={api.setClassFilter}
      pdfFilename={`Clasificacion_Fecha_${(event?.name || "fecha").replace(/\s+/g, "_")}_CNA.pdf`}
    />
  );
}
