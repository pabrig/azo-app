import { useChampionship } from "../../app/championship-context";
import { classNamesWithInscripcion, resultsClassFilter } from "../../domain/model";
import { fechasWithResults, rankedOverall } from "../../domain/scoring";
import { ResultadosView } from "./Resultados.view";

export function Ranking() {
  const api = useChampionship();
  const archive = api.seasonViewMode === "archive";
  const upcomingEmpty = api.seasonViewMode === "upcoming" && !api.state.sailors.length;
  const filter = resultsClassFilter(api.state, null);
  const classFilterNames = classNamesWithInscripcion(api.state, null);
  const scope = { ...api.state, classFilter: filter };
  const resultFechas = fechasWithResults(scope);
  const rows = resultFechas.length
    ? rankedOverall(scope).map((sailor, index) => ({
        id: sailor.id,
        position: index + 1,
        sailNumber: sailor.sailNumber,
        name: sailor.name,
        boatClass: sailor.boatClass,
        cells: sailor.breakdown.map(String),
        net: sailor.net
      }))
    : [];

  return (
    <ResultadosView
      title={archive ? "Campeonato general" : "Clasificación Final"}
      titleLine1={archive ? "Campeonato" : "Clasificación"}
      titleLine2={archive ? "general" : "Final"}
      classLabel={upcomingEmpty ? "Sin inscriptos" : filter}
      tableEmptyLabel={
        upcomingEmpty
          ? `El Campeonato ${api.viewSeasonId} todavía no tiene inscriptos. Cuando abra la temporada, la clasificación se publicará acá.`
          : undefined
      }
      year={api.viewSeasonId}
      stamp={new Date().toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}
      columns={resultFechas.map((event, index) => event.name.replace("Fecha ", "F") || `F${index + 1}`)}
      rows={rows}
      classNames={classFilterNames}
      classFilter={filter}
      onClassFilter={api.setClassFilter}
      legendScope="final"
      archive={archive}
      pdfFilename="Clasificacion_Final_CNA.pdf"
      note={
        archive ? (
          resultFechas.length ? undefined : (
            <p>Este campeonato archivado no tiene fechas con resultados publicados.</p>
          )
        ) : upcomingEmpty ? (
          <p>Elegí la temporada en curso en el header para ver resultados e inscribirte.</p>
        ) : (
          <p>
            {resultFechas.length
              ? "Menor total gana. Cada columna es el neto de esa fecha. Sin inscripción a una fecha suma DNC cuando esa fecha entra al campeonato; fechas futuras sin carga muestran 0 hasta publicarse."
              : "Todavía no hay fechas con resultados cargados. La clasificación final se publicará cuando la comisión empiece la carga."}
          </p>
        )
      }
    />
  );
}
