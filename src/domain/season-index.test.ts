import { describe, expect, it } from "vitest";
import { builtInSeasonIndex, type SeasonIndex } from "./seasons";

/** Misma regla que normalizeSeasonIndex en local-store (sin DOM). */
function normalizeActiveId(parsed: SeasonIndex): string {
  const fallback = builtInSeasonIndex();
  const archived = parsed.archivedCloudRows || {};
  let activeId = parsed.activeId || fallback.activeId;
  if (activeId !== fallback.activeId && !archived[activeId] && !Object.keys(archived).length) {
    const activeYear = Number.parseInt(activeId, 10);
    const defaultYear = Number.parseInt(fallback.activeId, 10);
    if (Number.isFinite(activeYear) && Number.isFinite(defaultYear) && activeYear > defaultYear) {
      activeId = fallback.activeId;
    }
  }
  return activeId;
}

describe("índice de temporadas", () => {
  it("no deja 2027 activa si todavía no se archivó 2026", () => {
    const parsed: SeasonIndex = {
      activeId: "2027",
      seasons: builtInSeasonIndex().seasons,
      archivedCloudRows: {}
    };
    expect(normalizeActiveId(parsed)).toBe("2026");
  });

  it("respeta 2027 activa después de archivar 2026", () => {
    const parsed: SeasonIndex = {
      activeId: "2027",
      seasons: builtInSeasonIndex().seasons,
      archivedCloudRows: { "2026": "season-2026" }
    };
    expect(normalizeActiveId(parsed)).toBe("2027");
  });
});