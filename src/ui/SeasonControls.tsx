import type { SeasonIndex } from "../domain/seasons";
import { seasonHasArchive, seasonLabel } from "../domain/seasons";

export type SeasonViewMode = "active" | "archive" | "upcoming";

export function resolveSeasonViewMode(index: SeasonIndex, viewSeasonId: string): SeasonViewMode {
  if (viewSeasonId === index.activeId) return "active";
  if (seasonHasArchive(index, viewSeasonId)) return "archive";
  return "upcoming";
}

export function SeasonBanner({
  mode,
  label,
  activeLabel,
  nextSeasonLabel,
  isAdmin,
  onBackToActive,
  onStartNewSeason
}: {
  mode: SeasonViewMode;
  label: string;
  activeLabel: string;
  nextSeasonLabel?: string;
  isAdmin: boolean;
  onBackToActive: () => void;
  onStartNewSeason?: () => void;
}) {
  const showAdminOnActive = mode === "active" && isAdmin && nextSeasonLabel && onStartNewSeason;
  if (mode === "active" && !showAdminOnActive) return null;

  const archive = mode === "archive";
  const upcoming = mode === "upcoming";

  return (
    <div
      className={`rounded-xl border px-3 py-2.5 text-xs leading-relaxed ${
        archive
          ? "border-amber-400/30 bg-amber-500/10 text-amber-100/95"
          : showAdminOnActive
            ? "border-white/15 bg-sea-800/80 text-slate-200"
            : "border-cyan-400/25 bg-cyan-500/10 text-slate-200"
      }`}
    >
      {archive ? (
        <p>
          <strong className="font-semibold text-amber-200">{label}</strong> · temporada finalizada. Solo consulta de
          clasificaciones e inscriptos (no se guardan cambios).
        </p>
      ) : upcoming ? (
        <p>
          <strong className="font-semibold text-cyan-200">{label}</strong> todavía no está en curso. Seguí en{" "}
          <strong className="font-semibold text-slate-100">{activeLabel}</strong> para la temporada actual.
        </p>
      ) : (
        <p>
          Temporada en curso: <strong className="font-semibold text-slate-100">{activeLabel}</strong>. Cuando cierre, podés
          archivarla y abrir <strong className="font-semibold text-cyan-200">{nextSeasonLabel}</strong> (las inscripciones y
          fechas empiezan de cero; el archivo queda disponible para consulta).
        </p>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        {!showAdminOnActive ? (
          <button
            type="button"
            onClick={onBackToActive}
            className="rounded-lg bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-slate-100 hover:bg-white/15"
          >
            Volver a {activeLabel}
          </button>
        ) : null}
        {(upcoming || showAdminOnActive) && isAdmin && onStartNewSeason && nextSeasonLabel ? (
          <button
            type="button"
            onClick={onStartNewSeason}
            className="rounded-lg bg-cyan-500 px-3 py-1.5 text-[11px] font-semibold text-sea-900 hover:bg-cyan-400"
          >
            {showAdminOnActive
              ? `Archivar ${activeLabel} e iniciar ${nextSeasonLabel}`
              : `Cerrar temporada actual e iniciar ${label}`}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function SeasonSelect({
  index,
  viewSeasonId,
  onChange,
  layout = "compact"
}: {
  index: SeasonIndex;
  viewSeasonId: string;
  onChange: (id: string) => void;
  layout?: "compact" | "header";
}) {
  const full = layout === "header";
  return (
    <label className={`flex items-center gap-1.5 min-w-0 ${full ? "w-full" : ""}`}>
      <span className={full ? "shrink-0 text-[11px] font-semibold text-cyan-400/90" : "sr-only"}>Temporada</span>
      <select
        value={viewSeasonId}
        onChange={(event) => onChange(event.target.value)}
        className={
          full
            ? "w-full min-w-0 rounded-lg border border-white/15 bg-sea-800/90 px-2.5 py-2 text-xs sm:text-sm font-semibold text-cyan-100 focus:outline-none focus:ring-1 focus:ring-cyan-400/50"
            : "max-w-[9.5rem] sm:max-w-[11rem] truncate rounded-lg border border-white/15 bg-sea-800/90 px-2 py-1 text-[10px] sm:text-[11px] font-semibold text-cyan-300/95 focus:outline-none focus:ring-1 focus:ring-cyan-400/50"
        }
        aria-label="Elegir temporada del campeonato"
      >
        {index.seasons.map((season) => {
          const isActive = season.id === index.activeId;
          const archived = seasonHasArchive(index, season.id) && !isActive;
          let suffix = "";
          if (isActive) suffix = " · en curso";
          else if (archived) suffix = " · archivo";
          else suffix = " · próximo";
          return (
            <option key={season.id} value={season.id}>
              {season.label}
              {suffix}
            </option>
          );
        })}
      </select>
    </label>
  );
}

export function seasonHeaderSubtitle(index: SeasonIndex, viewSeasonId: string) {
  const label = seasonLabel(index, viewSeasonId);
  const mode = resolveSeasonViewMode(index, viewSeasonId);
  if (mode === "active") return `${label} · en curso`;
  if (mode === "archive") return `${label} · archivo`;
  return `${label} · próximo`;
}