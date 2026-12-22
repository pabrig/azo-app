import type { ResultadosVista } from "../../domain/types";
import { SegmentedControl } from "../../ui/SegmentedControl";
import { FechaBar } from "../../ui/primitives";

const VISTA_OPTIONS: { value: ResultadosVista; label: string }[] = [
  { value: "general", label: "Campeonato" },
  { value: "fecha", label: "Por fecha" }
];

export function ResultadosToolbar({
  vista,
  onVista,
  fechaEvents,
  activeFechaId,
  onSelectFecha,
  fechaEmptyMessage
}: {
  vista: ResultadosVista;
  onVista: (vista: ResultadosVista) => void;
  fechaEvents: { id: string; name: string }[];
  activeFechaId: string;
  onSelectFecha: (id: string) => void;
  fechaEmptyMessage?: string;
}) {
  const fechaActiva = vista === "fecha";

  return (
    <div className="resultados-toolbar">
      <SegmentedControl
        ariaLabel="Campeonato o por fecha"
        value={vista}
        onChange={onVista}
        options={VISTA_OPTIONS}
      />
      <div className="resultados-toolbar__fecha-slot" data-active={fechaActiva ? "true" : "false"}>
        <p className="resultados-toolbar__fecha-hint" aria-hidden={fechaActiva ? undefined : true}>
          Elegí <strong>Por fecha</strong> para cambiar la jornada
        </p>
        <div className="resultados-toolbar__fecha-bar">
          <FechaBar
            events={fechaEvents}
            activeId={activeFechaId}
            onSelect={onSelectFecha}
            emptyMessage={fechaEmptyMessage}
          />
        </div>
      </div>
    </div>
  );
}