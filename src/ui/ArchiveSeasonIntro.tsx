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
    <details className="archive-intro">
      <summary className="archive-intro__summary">
        <span className="archive-intro__title">{seasonLabel}</span>
        <span className="archive-intro__badge">Archivo</span>
      </summary>
      <div className="archive-intro__body">
        <p className="archive-intro__text">Solo lectura. Menor puntaje gana. Elegí tu clase en la tabla.</p>
        <button type="button" onClick={onBackToActive} className="archive-intro__back">
          Volver a {activeSeasonLabel}
        </button>
      </div>
    </details>
  );
}