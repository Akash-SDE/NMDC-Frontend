import { useCallback, useState } from "react";
import { useLocation } from "react-router-dom";
import Header from "./Header";
import TopNav from "./TopNav";
import MobileNavDrawer from "./MobileNavDrawer";
import AppBreadcrumb from "./AppBreadcrumb";
import { ROUTES } from "../../constants/routes";

export default function Layout({ children }) {
  const location = useLocation();
  const isOperationsCockpit = location.pathname.startsWith(ROUTES.ADMIN.OPERATIONS_COCKPIT);
  const isDailyOverview = location.pathname === ROUTES.ADMIN.DASHBOARD;
  const isDashboardArea = isOperationsCockpit || isDailyOverview;
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handleCloseMobileNav = useCallback(() => setMobileNavOpen(false), []);
  const handleOpenMobileNav = useCallback(() => setMobileNavOpen(true), []);

  return (
    <div className="flex h-dvh max-h-dvh min-h-0 w-full flex-col overflow-hidden bg-[#f3f5f8]">
      <MobileNavDrawer isOpen={mobileNavOpen} onClose={handleCloseMobileNav} />

      <div className="relative z-30 shrink-0 border-b border-slate-200/80 bg-[#f3f5f8] shadow-sm">
        <Header onMenuClick={handleOpenMobileNav} compact={isDashboardArea} />
        <div className="hidden border-t border-slate-200/70 bg-white/95 md:block">
          <TopNav />
        </div>
      </div>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {!isDashboardArea ? (
          <div className="shrink-0 px-2 pt-1 pb-0 sm:px-3">
            <AppBreadcrumb compact />
          </div>
        ) : null}
        <main
          className={
            isDashboardArea
              ? "flex min-h-0 flex-1 flex-col overflow-hidden p-0"
              : "flex min-h-0 flex-1 flex-col overflow-hidden px-2 pb-2 pt-0 sm:px-3"
          }
        >
          {children}
        </main>
      </div>
    </div>
  );
}