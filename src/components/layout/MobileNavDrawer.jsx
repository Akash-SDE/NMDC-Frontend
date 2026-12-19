import { CloseIcon, Logo } from "../icons";
import NavigationSections from "./NavigationSections";
import { useAppNavigation } from "./useAppNavigation";

export default function MobileNavDrawer({ isOpen, onClose }) {
  const nav = useAppNavigation({ onNavigate: onClose });

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] transition-opacity duration-300 md:hidden ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={`fixed left-0 top-0 z-50 flex h-dvh w-[min(100vw-3rem,20rem)] flex-col border-r border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-out md:hidden ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-hidden={!isOpen}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Logo size={32} className="h-8 w-8 shrink-0 object-contain" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-800">NMDC</p>
              <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                Navigation
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close navigation menu"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
          <NavigationSections
            sections={nav.sections}
            signOutItem={nav.signOutItem}
            currentRoute={nav.currentRoute}
            openSubmenus={nav.openSubmenus}
            isItemActive={nav.isItemActive}
            onItemClick={nav.handleItemClick}
            onSignOut={nav.handleSignOut}
          />
        </nav>
      </aside>
    </>
  );
}