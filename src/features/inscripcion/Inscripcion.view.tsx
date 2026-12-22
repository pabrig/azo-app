import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Fecha, Sailor } from "../../domain/types";
import { Card, Field, controlClass } from "../../ui/primitives";

export type InscripcionDraft = {
  sailNumber: string;
  boatClass: string;
  name: string;
  category: string;
  club: string;
  celular: string;
  dni: string;
  fecha: string;
};

export function InscripcionView({
  draft,
  classes,
  categories,
  fechas,
  brief,
  canRegister,
  isAdmin,
  readOnly,
  sailors,
  onChange,
  onSubmit,
  onEdit,
  onDelete,
  onVerResultados,
  selfRegistered,
  selfFechaLabel,
  selfFechasSummary,
  onClearSelfRegistration,
  seasonUpcoming
}: {
  draft: InscripcionDraft;
  classes: string[];
  categories: string[];
  fechas: { id: string; label: string; registrationClosed?: boolean }[];
  brief: Fecha | null;
  canRegister: boolean;
  isAdmin: boolean;
  readOnly?: boolean;
  sailors: { sailor: Sailor; fechas: string }[];
  onChange: (patch: Partial<InscripcionDraft>) => void;
  onSubmit: (event: FormEvent) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void | Promise<void>;
  onVerResultados?: () => void;
  selfRegistered: Sailor | null;
  selfFechaLabel: string;
  selfFechasSummary: string;
  onClearSelfRegistration: () => void;
  seasonUpcoming?: boolean;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const previousCount = useRef(sailors.length);
  const [extraOpen, setExtraOpen] = useState(false);

  useEffect(() => {
    if (sailors.length > previousCount.current && listRef.current) {
      const list = listRef.current;
      list.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
    }
    previousCount.current = sailors.length;
  }, [sailors.length]);

  return (
    <div className="inscripcion-layout space-y-3 min-w-0">
      {!readOnly && onVerResultados && !isAdmin ? (
        <div className="inscripcion-quick grid grid-cols-2 gap-2">
   
        </div>
      ) : null}
      {selfRegistered ? (
        <Card className="border-cyan-400/35 bg-cyan-500/10 space-y-3 shadow-lg">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-bold text-base text-cyan-100">Ya estás inscripto</h2>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">{selfFechaLabel}</p>
            </div>
            <span className="shrink-0 text-[10px] uppercase tracking-wider text-cyan-300 font-semibold">Listo</span>
          </div>
          <div className="rounded-xl border border-white/10 bg-sea-900/50 p-3 space-y-2">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-cyan-400 bg-sea-900 border border-white/10 px-2 py-1 rounded-lg text-sm">
                {selfRegistered.sailNumber}
              </span>
              <p className="font-semibold text-sm min-w-0 truncate">{selfRegistered.name}</p>
            </div>
            <p className="text-[11px] text-slate-400">
              {selfRegistered.boatClass} · {selfRegistered.category} · {selfRegistered.club}
            </p>
            {selfFechasSummary ? (
              <p className="text-[11px] text-cyan-400/90 leading-snug">
                <span className="text-slate-500">Tus fechas: </span>
                {selfFechasSummary}
              </p>
            ) : null}
          </div>
          <Field label="Ver otra fecha">
            <select
              value={draft.fecha}
              onChange={(event) => onChange({ fecha: event.target.value })}
              className={controlClass}
            >
              {fechas.map((fecha) => (
                <option key={fecha.id} value={fecha.id} disabled={fecha.registrationClosed}>
                  {fecha.label}
                  {fecha.registrationClosed ? " (cerrada)" : ""}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] text-slate-400 leading-snug">
              Si elegís una fecha donde todavía no estás anotado, aparece el formulario para sumarte sin repetir todo
              desde cero.
            </p>
          </Field>
          {onVerResultados ? (
            <button
              type="button"
              onClick={onVerResultados}
              className="w-full rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm font-semibold text-slate-100 hover:bg-white/10"
            >
              Ver clasificaciones
            </button>
          ) : null}
          {!readOnly ? (
            <button
              type="button"
              onClick={onClearSelfRegistration}
              className="w-full text-center text-[11px] text-slate-500 underline-offset-2 hover:text-slate-400 hover:underline"
            >
              Inscribir a otra persona en este dispositivo
            </button>
          ) : null}
        </Card>
      ) : seasonUpcoming ? (
        <Card className="border-cyan-400/25 bg-cyan-500/5 space-y-2">
          <h2 className="font-bold text-sm">Temporada próxima</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Este campeonato todavía no está abierto: no hay fechas ni inscriptos. Volvé a la temporada en curso en el
            header para anotarte o ver clasificaciones.
          </p>
        </Card>
      ) : canRegister && !readOnly ? (
      <form
        id="inscripcion-form"
        onSubmit={onSubmit}
        className="bg-sea-800 rounded-2xl p-4 lg:p-5 border border-white/10 space-y-3 shadow-lg"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bold text-base">Inscribirme</h2>
          <span className="text-[10px] uppercase tracking-wider text-cyan-400 font-semibold shrink-0">Por fecha</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <Field label="Nº vela *" className="col-span-2 sm:col-span-1">
            <input
              required
              autoComplete="off"
              placeholder="ARG 21054"
              value={draft.sailNumber}
              onChange={(event) => onChange({ sailNumber: event.target.value })}
              className={controlClass}
            />
          </Field>
          <Field label="Clase *" className="col-span-2 sm:col-span-1">
            <select
              value={draft.boatClass}
              onChange={(event) => onChange({ boatClass: event.target.value })}
              className={controlClass}
            >
              {classes.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Nombre del timonel *">
          <input
            required
            autoComplete="name"
            placeholder="Nombre y apellido"
            value={draft.name}
            onChange={(event) => onChange({ name: event.target.value })}
            className={controlClass}
          />
        </Field>
        <div className="grid grid-cols-2 gap-2.5">
          <Field label="Categoría">
            <select
              value={draft.category}
              onChange={(event) => onChange({ category: event.target.value })}
              className={controlClass}
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Club">
            <input
              placeholder="CNA"
              value={draft.club}
              onChange={(event) => onChange({ club: event.target.value })}
              className={controlClass}
            />
          </Field>
        </div>
        <button
          type="button"
          className="w-full text-left text-xs font-semibold text-cyan-400/90 py-1"
          onClick={() => setExtraOpen((open) => !open)}
        >
          {extraOpen ? "− Ocultar datos opcionales" : "+ Celular y DNI (opcional)"}
        </button>
        {extraOpen ? (
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Celular">
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="11 1234-5678"
                value={draft.celular}
                onChange={(event) => onChange({ celular: event.target.value })}
                className={controlClass}
              />
            </Field>
            <Field label="DNI">
              <input
                inputMode="numeric"
                autoComplete="off"
                placeholder="12345678"
                value={draft.dni}
                onChange={(event) => onChange({ dni: event.target.value })}
                className={controlClass}
              />
            </Field>
          </div>
        ) : null}
        <Field label="¿A qué fecha? *">
          <select
            required
            value={draft.fecha}
            onChange={(event) => onChange({ fecha: event.target.value })}
            className={controlClass}
          >
            {fechas.map((fecha) => (
              <option key={fecha.id} value={fecha.id} disabled={fecha.registrationClosed}>
                {fecha.label}
                {fecha.registrationClosed ? " (cerrada)" : ""}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-[11px] text-slate-400 leading-snug">
            Una inscripción por cada fecha en la que quieras regatar. La próxima fecha abierta viene preseleccionada.
          </p>
        </Field>
        <button
          type="submit"
          disabled={!fechas.length}
          className="w-full bg-cyan-500 text-sea-900 font-bold py-3 rounded-xl active:scale-[0.99] disabled:opacity-50"
        >
          Listo, inscribirme
        </button>
      </form>
      ) : (
        <Card className="border-amber-400/25 bg-amber-500/5 space-y-2">
          <h2 className="font-bold text-sm">Inscripción cerrada</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Esta fecha ya se disputó. Como timonel podés consultar quién está inscripto y descargar AR/IR; la comisión
            puede inscribir si hace falta.
          </p>
          {!isAdmin && brief?.date ? (
            <p className="text-[11px] text-slate-500">
              Regata: {brief.date.split("-").reverse().join("/")}
            </p>
          ) : null}
        </Card>
      )}

      <Card>
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-bold text-sm">{brief ? `Inscriptos · ${brief.name}` : "Inscriptos"}</h3>
          <span className="text-xs font-bold bg-cyan-500/20 text-cyan-400 px-2 py-0.5 rounded-full">{sailors.length}</span>
        </div>
        <div ref={listRef} className="competitor-scroll divide-y divide-white/5">
          {!brief ? (
            <p className="py-6 text-center text-xs text-slate-500">Creá una fecha para empezar.</p>
          ) : sailors.length ? (
            sailors.map(({ sailor, fechas: fechaText }) => (
              <div key={sailor.id} className="py-2.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  className="flex items-center gap-2 min-w-0 text-left flex-1 disabled:cursor-default"
                  onClick={() => onEdit(sailor.id)}
                  disabled={!isAdmin}
                >
                  <span className="font-mono font-bold text-cyan-400 bg-sea-900 border border-white/10 px-2 py-1 rounded-lg text-[11px]">
                    {sailor.sailNumber}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{sailor.name}</p>
                    <p className="text-[10px] text-slate-400">
                      {sailor.boatClass} · {sailor.category} · {sailor.club}
                    </p>
                    {isAdmin && (sailor.celular || sailor.dni) ? (
                      <p className="text-[10px] text-slate-500">
                        {[sailor.dni ? `DNI ${sailor.dni}` : null, sailor.celular]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    ) : null}
                    <p className="text-[10px] text-cyan-400/80">{fechaText}</p>
                  </div>
                </button>
                {isAdmin && !readOnly ? (
                  <button
                    type="button"
                    onClick={() => onDelete(sailor.id)}
                    className="text-slate-500 text-xs px-2"
                    title="Quitar de esta fecha"
                  >
                    ✕
                  </button>
                ) : null}
              </div>
            ))
          ) : (
            <p className="py-6 text-center text-xs text-slate-500">Nadie inscripto aún en {brief.name}.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
