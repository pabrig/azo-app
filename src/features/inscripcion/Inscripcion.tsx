import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useChampionship } from "../../app/championship-context";
import { clearCompetitorSailorId, readCompetitorSailorId } from "../../data/local-store";
import {
  categoriesForClass,
  classNames,
  currentEvent,
  fechaLabel,
  isFechaRegistrationClosed,
  preferredClassName,
  sailorFechas,
  sailorFechasStored,
  sailorsInFecha
} from "../../domain/model";
import { InscripcionView, type InscripcionDraft } from "./Inscripcion.view";
import { AppModal } from "../../ui/AppModal";
import { Field, controlClass } from "../../ui/primitives";
import { confirmSaveSailor } from "../../ui/commission-messages";
import { useConfirm } from "../../ui/confirm";
import type { Sailor } from "../../domain/types";

export function Inscripcion() {
  const api = useChampionship();
  const confirm = useConfirm();
  const event = currentEvent(api.state);
  const classes = classNames(api.state);
  const [editing, setEditing] = useState<Sailor | null>(null);
  const [editingFechas, setEditingFechas] = useState<string[]>([]);
  const [competitorRev, setCompetitorRev] = useState(0);
  const [draft, setDraft] = useState<InscripcionDraft>(() => ({
    sailNumber: "",
    boatClass: preferredClassName(api.state),
    name: "",
    category: "General",
    club: "",
    celular: "",
    dni: "",
    fecha: api.state.fecha
  }));

  const categories = categoriesForClass(api.state, draft.boatClass);
  const editCategories = categoriesForClass(api.state, editing?.boatClass || draft.boatClass);

  useEffect(() => {
    if (!classes.includes(draft.boatClass)) {
      setDraft((current) => ({ ...current, boatClass: preferredClassName(api.state) }));
    }
  }, [api.state, classes, draft.boatClass]);

  useEffect(() => {
    if (!categories.includes(draft.category)) {
      setDraft((current) => ({ ...current, category: categories[0] || "General" }));
    }
  }, [categories, draft.category]);

  useEffect(() => {
    if (api.state.fecha && api.state.fecha !== draft.fecha) {
      setDraft((current) => ({ ...current, fecha: api.state.fecha }));
    }
  }, [api.state.fecha, draft.fecha]);

  const competitorSailorId = useMemo(() => {
    if (api.isAdmin) return null;
    return readCompetitorSailorId(api.viewSeasonId);
  }, [api.isAdmin, api.viewSeasonId, competitorRev, api.state.sailors]);

  const me = useMemo(() => {
    if (!competitorSailorId) return null;
    return api.state.sailors.find((item) => item.id === competitorSailorId) ?? null;
  }, [api.state.sailors, competitorSailorId]);

  const viewFechaId = draft.fecha;
  const meOnViewFecha = Boolean(
    me && sailorFechas(me, api.state.events).some((id) => id === viewFechaId)
  );

  useEffect(() => {
    if (api.isAdmin || !me || meOnViewFecha) return;
    setDraft((current) => ({
      ...current,
      sailNumber: me.sailNumber,
      boatClass: me.boatClass,
      name: me.name,
      category: me.category,
      club: me.club,
      celular: me.celular || "",
      dni: me.dni || ""
    }));
  }, [api.isAdmin, me, meOnViewFecha, viewFechaId]);

  const registrationEvent =
    api.state.events.find((item) => item.id === draft.fecha) ?? event ?? null;
  const canRegister =
    api.isAdmin || !registrationEvent || !isFechaRegistrationClosed(registrationEvent);

  async function onSubmit(eventForm: FormEvent) {
    eventForm.preventDefault();
    if (!canRegister) return;
    if (api.isAdmin) {
      const fechaName = fechaLabel(api.state.events, draft.fecha);
      const ok = await confirm({
        title: "Confirmar inscripción",
        message: `¿Inscribir a ${draft.name.trim() || "este timonel"} en ${fechaName}?`,
        confirmLabel: "Inscribir"
      });
      if (!ok) return;
    }
    api.registerSailor({
      sailNumber: draft.sailNumber,
      boatClass: draft.boatClass,
      name: draft.name,
      category: draft.category,
      club: draft.club,
      celular: draft.celular,
      dni: draft.dni,
      fecha: draft.fecha
    });
    setDraft((current) => ({ ...current, sailNumber: "", name: "", club: "", celular: "", dni: "" }));
  }

  const sailors = event
    ? sailorsInFecha(api.state, event.id).map((sailor) => ({
        sailor,
        fechas: sailorFechas(sailor, api.state.events)
          .map((id) => fechaLabel(api.state.events, id))
          .join(" · ")
      }))
    : [];

  return (
    <>
    <InscripcionView
      draft={draft}
      classes={classes}
      categories={categories}
      fechas={api.state.events.map((item) => ({
        id: item.id,
        label: fechaLabel(api.state.events, item.id),
        registrationClosed: !api.isAdmin && isFechaRegistrationClosed(item)
      }))}
      brief={event}
      canRegister={canRegister}
      selfRegistered={!api.isAdmin && meOnViewFecha && me ? me : null}
      selfFechaLabel={fechaLabel(api.state.events, viewFechaId)}
      selfFechasSummary={
        me
          ? sailorFechas(me, api.state.events)
              .map((id) => fechaLabel(api.state.events, id))
              .join(" · ")
          : ""
      }
      seasonUpcoming={api.seasonViewMode === "upcoming"}
      onClearSelfRegistration={() => {
        clearCompetitorSailorId();
        setCompetitorRev((rev) => rev + 1);
        setDraft({
          sailNumber: "",
          boatClass: preferredClassName(api.state),
          name: "",
          category: "General",
          club: "",
          celular: "",
          dni: "",
          fecha: draft.fecha
        });
      }}
      sailors={sailors}
      isAdmin={api.isAdmin}
      onChange={(patch) => {
        if (patch.fecha) api.setFecha(patch.fecha);
        setDraft((current) => ({ ...current, ...patch }));
      }}
      onSubmit={onSubmit}
      readOnly={api.isSeasonReadOnly}
      onVerResultados={() => {
        api.setResultadosVista("general");
        api.setTab("clasificaciones");
      }}
      onEdit={(id) => {
        const sailor = api.state.sailors.find((item) => item.id === id);
        if (sailor) {
          setEditing({ ...sailor });
          setEditingFechas(sailorFechasStored(sailor).length ? sailorFechasStored(sailor) : sailorFechas(sailor, api.state.events));
        }
      }}
      onDelete={async (id) => {
        if (!api.isAdmin) {
          api.deleteSailor(id);
          return;
        }
        const fechaId = event?.id;
        const ok = await confirm({
          title: fechaId ? "Quitar de esta fecha" : "Eliminar inscripto",
          message: fechaId
            ? "Dejará de estar inscripto en la fecha seleccionada. Si es su única fecha, se elimina del campeonato."
            : "Se quita a esta persona del campeonato. Podés volver a inscribirla después.",
          confirmLabel: fechaId ? "Quitar" : "Eliminar",
          danger: true
        });
        if (!ok) return;
        if (fechaId) api.removeSailorFromFecha(id, fechaId);
        else api.deleteSailor(id);
      }}
    />
    <AppModal
      open={Boolean(editing)}
      size="wide"
      title={editing?.name || "Inscripto"}
      kicker="Editar"
      onClose={() => setEditing(null)}
      footer={
        <>
          <button type="button" className="app-modal-btn app-modal-btn--ghost" onClick={() => setEditing(null)}>
            Cancelar
          </button>
          <button
            type="button"
            className="app-modal-btn app-modal-btn--primary"
            onClick={async () => {
              if (!editing) return;
              const ok = await confirm(confirmSaveSailor(editing.name));
              if (!ok) return;
              const category = editCategories.includes(editing.category)
                ? editing.category
                : editCategories[0] || "General";
              if (
                api.updateSailor({
                  id: editing.id,
                  sailNumber: editing.sailNumber,
                  boatClass: editing.boatClass,
                  name: editing.name,
                  category,
                  club: editing.club,
                  celular: editing.celular,
                  dni: editing.dni,
                  fechas: editingFechas
                })
              ) {
                setEditing(null);
              }
            }}
          >
            Guardar
          </button>
        </>
      }
    >
      {editing ? (
        <div className="space-y-2.5">
          <Field label="Nº vela *">
            <input
              value={editing.sailNumber}
              onChange={(event) => setEditing({ ...editing, sailNumber: event.target.value })}
              className={controlClass}
            />
          </Field>
          <Field label="Nombre *">
            <input
              value={editing.name}
              onChange={(event) => setEditing({ ...editing, name: event.target.value })}
              className={controlClass}
            />
          </Field>
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Clase">
              <select
                value={editing.boatClass}
                onChange={(event) => setEditing({ ...editing, boatClass: event.target.value })}
                className={controlClass}
              >
                {classes.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Categoría">
              <select
                value={editCategories.includes(editing.category) ? editing.category : editCategories[0] || ""}
                onChange={(event) => setEditing({ ...editing, category: event.target.value })}
                className={controlClass}
              >
                {editCategories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Club">
            <input
              value={editing.club}
              onChange={(event) => setEditing({ ...editing, club: event.target.value })}
              className={controlClass}
            />
          </Field>
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Celular">
              <input
                type="tel"
                value={editing.celular || ""}
                onChange={(event) => setEditing({ ...editing, celular: event.target.value })}
                className={controlClass}
              />
            </Field>
            <Field label="DNI">
              <input
                inputMode="numeric"
                value={editing.dni || ""}
                onChange={(event) => setEditing({ ...editing, dni: event.target.value })}
                className={controlClass}
              />
            </Field>
          </div>
          <Field label="Inscripción por fecha">
            <div className="space-y-1.5 max-h-40 overflow-y-auto rounded-xl border border-white/10 bg-sea-900/50 p-2.5">
              {api.state.events.map((item) => {
                const checked = editingFechas.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer py-0.5"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setEditingFechas((current) =>
                          checked ? current.filter((id) => id !== item.id) : [...current, item.id].sort()
                        );
                      }}
                      className="rounded border-white/20"
                    />
                    <span className="truncate">{fechaLabel(api.state.events, item.id)}</span>
                  </label>
                );
              })}
            </div>
            <p className="mt-1.5 text-[10px] text-slate-500 leading-snug">
              La comisión puede anotar o quitar fechas sin borrar el historial del timonel en otras fechas.
            </p>
          </Field>
        </div>
      ) : null}
    </AppModal>
    </>
  );
}
