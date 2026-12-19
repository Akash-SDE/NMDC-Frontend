import { iconMap, ChevronDownIcon } from "../icons";

/**
 * Vertical navigation list (mobile drawer) — same hierarchy as legacy sidebar.
 */
export default function NavigationSections({
  sections,
  signOutItem,
  currentRoute,
  openSubmenus,
  isItemActive,
  onItemClick,
  onSignOut,
}) {
  return (
    <div className="flex flex-col gap-1">
      {sections.map((section) => (
        <div key={section.id} className="space-y-0.5">
          {section.title ? (
            <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">
              {section.title}
            </p>
          ) : null}
          {section.items.map((item) => {
            const Icon = iconMap[item.icon];
            const active = isItemActive(item);
            const hasKids = Array.isArray(item.children) && item.children.length > 0;
            const submenuOpen = !!openSubmenus[item.id];

            return (
              <div key={item.id}>
                <button
                  type="button"
                  onClick={() => onItemClick(item)}
                  aria-current={active && !hasKids ? "page" : undefined}
                  aria-expanded={hasKids ? submenuOpen : undefined}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium transition-colors ${
                    active
                      ? "border-l-[3px] border-blue-600 bg-blue-50/80 text-blue-700"
                      : "border-l-[3px] border-transparent text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {Icon ? (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                      <Icon size={16} className={active ? "text-blue-600" : "text-slate-500"} />
                    </span>
                  ) : null}
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {hasKids ? (
                    <ChevronDownIcon
                      className={`shrink-0 text-slate-400 transition-transform duration-200 ${
                        submenuOpen ? "rotate-180" : ""
                      }`}
                    />
                  ) : null}
                </button>
                {hasKids ? (
                  <div
                    className={`overflow-hidden transition-all duration-200 ease-out ${
                      submenuOpen ? "max-h-[480px] opacity-100" : "max-h-0 opacity-0"
                    }`}
                  >
                    <div className="ml-8 space-y-0.5 border-l border-slate-200 py-1 pl-3">
                      {item.children.map((child) => {
                        const childActive = currentRoute === child.id;
                        return (
                          <button
                            key={child.id}
                            type="button"
                            onClick={() => onItemClick(child, true)}
                            aria-current={childActive ? "page" : undefined}
                            className={`w-full rounded-md px-3 py-2 text-left text-[12px] font-medium transition-colors ${
                              childActive
                                ? "bg-blue-50 text-blue-700"
                                : "text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            {child.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ))}

      <div className="mt-2 border-t border-slate-200 pt-2">
        <button
          type="button"
          onClick={onSignOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-red-600 transition-colors hover:bg-red-50"
        >
          {(() => {
            const SignOutIcon = iconMap[signOutItem.icon];
            return SignOutIcon ? <SignOutIcon size={18} className="shrink-0" /> : null;
          })()}
          {signOutItem.label}
        </button>
      </div>
    </div>
  );
}