import { type ReactNode } from "react";
import type { SyncStatus, ToastState } from "../../app/championship-context";
import type { AppTabDef } from "../../app/tabs";
import type { TabId } from "../../domain/types";
import { ArchiveSeasonIntro } from "../../ui/ArchiveSeasonIntro";
import { CampeonatazoWordmark } from "../../ui/CampeonatazoWordmark";
import { BottomNav, FechaBar, SyncBadge, Toast, TopNav } from "../../ui/primitives";
import { IconLogOut } from "../../ui/nav-icons";
import type { SeasonIndex } from "../../domain/seasons";
import { SeasonBanner, SeasonSelect, type SeasonViewMode } from "../../ui/SeasonControls";

export function AppShellView({
  sync,
  toast,
  tab,
  showFechaBar,
  events,
  activeFechaId,
  onSelectFecha,
  showSync,
  showLogout,
  onLogout,
  onTab,
  canal,
  fechaBrief,
  seasonIndex,
  viewSeasonId,
  seasonViewMode,
  isAdmin,
  onSwitchSeason,
  onBackToActiveSeason,
  onCloseSeasonAndStartNext,
  navTabs,
  fechaBarEmptyMessage,
  children
}: {
  sync: SyncStatus;
  toast: ToastState;
  tab: TabId;
  navTabs: AppTabDef[];
  showFechaBar: boolean;
  events: { id: string; name: string }[];
  activeFechaId: string;
  onSelectFecha: (id: string) => void;
  fechaBarEmptyMessage?: string;
  showSync: boolean;
  showLogout: boolean;
  onLogout: () => void;
  onTab: (tab: TabId) => void;
  canal: ReactNode | null;
  fechaBrief: ReactNode | null;
  seasonIndex: SeasonIndex;
  viewSeasonId: string;
  seasonViewMode: SeasonViewMode;
  isAdmin: boolean;
  onSwitchSeason: (id: string) => void;
  onBackToActiveSeason: () => void;
  onCloseSeasonAndStartNext?: () => void;
  children: ReactNode;
}) {
  return (
    <div className="app-shell">
      <header className="app-header shrink-0 z-30 bg-sea-900/95 backdrop-blur-md border-b border-white/10">
        <div className="app-header-bar">
          <div className="app-header-inner app-header-top flex items-center gap-2 sm:gap-3 min-h-[var(--header-row1)]">
            <img
              src="/assets/cna-insignia.png"
              alt="Club Náutico Azopardo"
              className="h-9 w-9 lg:h-10 lg:w-10 rounded-lg object-cover bg-white shrink-0 ring-1 ring-white/20"
            />
            <div className="min-w-0 flex-1 flex justify-center">
              <CampeonatazoWordmark />
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {showSync ? <SyncBadge mode={sync.mode} label={sync.label} /> : null}
              {showLogout ? (
                <button
                  type="button"
                  onClick={onLogout}
                  className="app-icon-btn"
                  aria-label="Salir de comisión"
                  title="Salir"
                >
                  <IconLogOut size={20} />
                </button>
              ) : null}
            </div>
          </div>
          <div className="app-header-inner app-header-season flex items-center min-h-[var(--header-row2)] pt-0 pb-2">
            <SeasonSelect
              layout="header"
              index={seasonIndex}
              viewSeasonId={viewSeasonId}
              onChange={onSwitchSeason}
            />
          </div>
          <TopNav tab={tab} tabs={navTabs} onChange={onTab} />
        </div>
      </header>

      <main className="app-main flex-1 min-h-0 overflow-y-auto">
        <div className="app-main-inner space-y-2.5 sm:space-y-3 lg:space-y-4">
          {seasonViewMode === "archive" ? (
            <ArchiveSeasonIntro
              seasonLabel={seasonIndex.seasons.find((item) => item.id === viewSeasonId)?.label || viewSeasonId}
              activeSeasonLabel={
                seasonIndex.seasons.find((item) => item.id === seasonIndex.activeId)?.label || seasonIndex.activeId
              }
              onBackToActive={onBackToActiveSeason}
            />
          ) : (
            <SeasonBanner
              mode={seasonViewMode}
              label={seasonIndex.seasons.find((item) => item.id === viewSeasonId)?.label || viewSeasonId}
              activeLabel={
                seasonIndex.seasons.find((item) => item.id === seasonIndex.activeId)?.label || seasonIndex.activeId
              }
              nextSeasonLabel={
                seasonIndex.seasons.find((item) => Number(item.id) > Number(seasonIndex.activeId))?.label
              }
              isAdmin={isAdmin}
              onBackToActive={onBackToActiveSeason}
              onStartNewSeason={onCloseSeasonAndStartNext}
            />
          )}
          {canal}
          {fechaBrief}
          {showFechaBar ? (
            <div className="fecha-bar-wrap bg-sea-900/60 p-1 lg:p-1.5 rounded-xl border border-white/10">
              <FechaBar
                events={events}
                activeId={activeFechaId}
                onSelect={onSelectFecha}
                emptyMessage={fechaBarEmptyMessage}
              />
            </div>
          ) : null}
          {children}
        </div>
      </main>

      <BottomNav tab={tab} tabs={navTabs} onChange={onTab} />
      <Toast text={toast.text} visible={toast.visible} />
    </div>
  );
}