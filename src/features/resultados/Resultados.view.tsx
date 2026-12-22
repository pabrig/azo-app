import type { ReactNode } from "react";
import { ClassChips } from "../../ui/ClassChips";
import { ResultsScoringLegend } from "../../ui/ResultsScoringLegend";
import { ResultsCard, type ResultRow } from "../../ui/ResultsCard";
import { PdfExportLink } from "./PdfExportLink";

export function ResultadosView({
  title,
  titleLine1,
  titleLine2,
  classLabel,
  year,
  stamp,
  columns,
  rows,
  classNames,
  classFilter,
  onClassFilter,
  pdfFilename,
  legendScope,
  archive,
  note,
  tableEmptyLabel
}: {
  title: string;
  titleLine1: string;
  titleLine2?: string;
  classLabel: string;
  year: string;
  stamp: string;
  columns: string[];
  rows: ResultRow[];
  classNames: string[];
  classFilter: string;
  onClassFilter: (value: string) => void;
  pdfFilename: string;
  legendScope: "fecha" | "final";
  archive?: boolean;
  note?: ReactNode;
  tableEmptyLabel?: string;
}) {
  return (
    <div className="results-layout">
      {classNames.length > 1 ? (
        <div className="results-layout__filters">
          <ClassChips
            title={archive ? "Tu clase" : "Clase"}
            names={classNames}
            value={classFilter}
            onChange={onClassFilter}
            showAll={false}
          />
        </div>
      ) : null}

      <ResultsCard
        title={title}
        titleLine1={titleLine1}
        titleLine2={titleLine2}
        classLabel={classLabel}
        year={year}
        stamp={stamp}
        columns={columns}
        rows={rows}
        emptyLabel={tableEmptyLabel}
      />

      <aside className="results-layout__margin-bottom" aria-label="Ayuda y exportación">
        {note ? <div className="results-layout__note results-note">{note}</div> : null}
        <ResultsScoringLegend scope={legendScope} archive={archive} />
        {!archive ? (
          <div className="results-layout__footer">
            <PdfExportLink
              disabled={!rows.length}
              payload={{ title, classLabel, year, stamp, columns, rows, filename: pdfFilename }}
            />
          </div>
        ) : null}
      </aside>
    </div>
  );
}
