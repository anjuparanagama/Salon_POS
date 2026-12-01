import { useState, type PropsWithChildren } from "react";
import { Megaphone, Wrench, X } from "lucide-react";

import Sidebar, { type SidebarItem } from "../components/sidebar";
import TopHeader, { type TopHeaderProps } from "../components/topheader";
import BottomNav from "../components/bottom-nav";
import { OfflineIndicator } from "../components/pwa-install";
import { XmasSnowfall, XMAS_THEME_ENABLED } from "../themes/xmas";
import { usePlatformConfig } from "../hooks/use-platform-config";

export type MainLayoutProps = PropsWithChildren<{
  activeHref?: string;
  sidebarItems?: SidebarItem[];
  onNavigate?: (item: SidebarItem) => void;
  onSettingsClick?: () => void;
  onPackagesClick?: () => void;
  onLogoutClick?: () => void;
  settingsHref?: string;
  packagesHref?: string;
  logoutHref?: string;
  showTopHeader?: boolean;
  topHeaderProps?: TopHeaderProps;
}>;

export function MainLayout({
  activeHref = "/appointments",
  children,
  sidebarItems,
  onNavigate,
  onSettingsClick,
  onPackagesClick,
  onLogoutClick,
  settingsHref,
  packagesHref,
  logoutHref,
  showTopHeader = true,
  topHeaderProps,
}: MainLayoutProps) {
  const platformConfig = usePlatformConfig();
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const isXmasActive = XMAS_THEME_ENABLED && platformConfig.seasonal_theme === "xmas";
  const visibleAnnouncements = platformConfig.announcements.filter(
    (a) => a.is_active && !dismissedIds.includes(a.id)
  );

  return (
    <div
      className="relative flex h-screen w-full overflow-hidden"
      style={{
        background:
          "linear-gradient(180deg, #3A0524 0%, #5B0638 60%, #45052C 100%)",
      }}
    >
      {/* Seasonal Christmas Snowfall Background Layer */}
      {isXmasActive && <XmasSnowfall density="shell" className="z-0" />}

      {/* Offline Status Warning Indicator */}
      <OfflineIndicator />

      {/* Desktop Left Sidebar (hidden on mobile screens < md) */}
      <div className="relative z-10 hidden md:flex shrink-0">
        <Sidebar
          activeHref={activeHref}
          items={sidebarItems}
          onNavigate={onNavigate}
          onSettingsClick={onSettingsClick}
          onPackagesClick={onPackagesClick}
          onLogoutClick={onLogoutClick}
          settingsHref={settingsHref}
          packagesHref={packagesHref}
          logoutHref={logoutHref}
        />
      </div>

      {/* Main Content Area: edge-to-edge on mobile, rounded card on desktop */}
      <div className="relative z-10 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#FFF4F7] m-0 rounded-none md:mt-2 md:mr-2 md:rounded-tl-[1.125rem] md:rounded-tr-[1.125rem]">
        {showTopHeader && <TopHeader {...topHeaderProps} />}
        <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3.5 pt-2 pb-24 sm:px-6 sm:pt-2.5 sm:pb-6 md:pb-6">
          {(platformConfig.maintenance_mode || visibleAnnouncements.length > 0) && (
            <div className="mb-3 space-y-2">
              {platformConfig.maintenance_mode && (
                <div className="flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-900 shadow-2xs">
                  <Wrench className="size-4 shrink-0 text-amber-600" />
                  <span className="font-semibold">Maintenance Notice:</span>
                  <span>{platformConfig.maintenance_message || "Scheduled maintenance is in progress."}</span>
                </div>
              )}
              {visibleAnnouncements.map((ann) => (
                <div
                  key={ann.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-xs shadow-2xs ${
                    ann.severity === "warning" || ann.severity === "maintenance"
                      ? "border-amber-200 bg-amber-50 text-amber-900"
                      : ann.severity === "promo"
                        ? "border-pink-200 bg-pink-50 text-pink-950"
                        : "border-sky-200 bg-sky-50 text-sky-950"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Megaphone className="size-3.5 shrink-0" />
                    <span className="font-semibold shrink-0">{ann.title}:</span>
                    <span className="truncate">{ann.message}</span>
                  </div>
                  <button
                    type="button"
                    aria-label="Dismiss announcement"
                    onClick={() => setDismissedIds((prev) => [...prev, ann.id])}
                    className="rounded p-0.5 opacity-60 hover:opacity-100 cursor-pointer shrink-0"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar & More Drawer (visible strictly on < md) */}
      <BottomNav
        activeHref={activeHref}
        onNavigate={onNavigate}
        onSettingsClick={onSettingsClick}
        onPackagesClick={onPackagesClick}
        onLogoutClick={onLogoutClick}
        onPosClick={topHeaderProps?.onPosClick}
      />
    </div>
  );
}

export default MainLayout;
