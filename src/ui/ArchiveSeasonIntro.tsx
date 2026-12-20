export function ArchiveSeasonIntro({
  seasonLabel,
  activeSeasonLabel,
  onBackToActive
}: {
  seasonLabel: string;
  activeSeasonLabel: string;
  onBackToActive: () => void;
}) {
  return (
    <section
      className="rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-500/[0.12] to-sea-800/90 px-4 py-3.5 space-y-2"
      aria-label="Campeonato archivado"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <p className="text-[10px] uppercase tracking-wider font-semibold text-amber-300/90">Temporada finalizada</p>
          <h2 className="text-base font-bold text-slate-100 leading-tight">{seasonLabel}</h2>
        </div>
        <span className="shrink-0 rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-100">
          Solo lectura
        </span>
      </div>
      <p className="text-xs text-slate-300 leading-relaxed">
        Elegí tu <strong className="font-semibold text-slate-200">clase</strong> en la tabla. En{" "}
        <strong className="font-semibold text-cyan-300/95">Campeonato</strong> ves cómo cerraste el año (total y cada
        fecha). En <strong className="font-semibold text-cyan-300/95">Por fecha</strong> el detalle regata por regata del
        día que elijas arriba.
      </p>
      <button
        type="button"
        onClick={onBackToActive}
        className="text-[11px] font-semibold text-cyan-400 hover:text-cyan-300"
      >
        Volver a {activeSeasonLabel} (en curso) →
      </button>
    </section>
  );
}