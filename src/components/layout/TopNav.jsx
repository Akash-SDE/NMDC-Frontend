import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { iconMap, ChevronDownIcon, Logo } from "../icons";
import { useAppNavigation } from "./useAppNavigation";

function NavDropdownPanel({ item, currentRoute, onSelect, style, onMouseEnter, onMouseLeave }) {
  return (
    <div
      role="menu"
      aria-label={item.label}
      className="animate-slideDown max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl shadow-slate-200/80"
      style={style}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {item.children.map((child) => {
        const childActive = currentRoute === child.id;
        return (
          <button
            key={child.id}
            type="button"
            role="menuitem"
            onClick={() => onSelect(child.id)}
            className={`block w-full px-3.5 py-2 text-left text-[12px] font-medium transition-colors ${
              childActive
                ? "bg-blue-50 text-blue-700"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            {child.label}
          </button>
        );
      })}
    </div>
  );
}

export default function TopNav() {
  const nav = useAppNavigation();
  const { sections, currentRoute, isItemActive, goTo } = nav;
  const items = sections.flatMap((s) => s.items);

  const [openMenuId, setOpenMenuId] = useState(null);
  const [menuStyle, setMenuStyle] = useState(null);
  const triggerRefs = useRef({});
  const closeTimerRef = useRef(null);
  const listId = useId();

  const openItem = items.find((i) => i.id === openMenuId);

  function clearCloseTimer() {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }

  function scheduleClose() {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpenMenuId(null);
      setMenuStyle(null);
    }, 120);
  }

  function positionMenu(itemId) {
    const el = triggerRefs.current[itemId];
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = Math.max(220, rect.width);
    let left = rect.left;
    const maxLeft = window.innerWidth - width - 8;
    left = Math.min(Math.max(8, left), maxLeft);
    setMenuStyle({
      position: "fixed",
      top: rect.bottom + 6,
      left,
      minWidth: width,
      zIndex: 10000,
    });
  }

  function openDropdown(itemId) {
    clearCloseTimer();
    setOpenMenuId(itemId);
    requestAnimationFrame(() => positionMenu(itemId));
  }

  useEffect(() => {
    if (!openMenuId) return undefined;
    function onResize() {
      positionMenu(openMenuId);
    }
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [openMenuId]);

  useEffect(() => {
    if (!openMenuId) return undefined;
    function onKeyDown(e) {
      if (e.key === "Escape") {
        setOpenMenuId(null);
        setMenuStyle(null);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [openMenuId]);

  useEffect(() => () => clearCloseTimer(), []);

  return (
    <nav
      aria-label="Main navigation"
      className="flex h-11 min-w-0 items-center gap-0.5 overflow-x-auto scrollbar-hide px-1 sm:gap-1 sm:px-2"
    >
      <div className="mr-2 hidden shrink-0 items-center gap-2 border-r border-slate-200 pr-3 xl:flex">
        <Logo size={28} className="h-7 w-7 object-contain" />
        <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">NMDC</span>
      </div>

      {items.map((item) => {
        const Icon = iconMap[item.icon];
        const active = isItemActive(item);
        const hasKids = Array.isArray(item.children) && item.children.length > 0;
        const menuOpen = openMenuId === item.id;

        if (!hasKids) {
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => goTo(item.id)}
              aria-current={active ? "page" : undefined}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-colors sm:px-3 sm:text-[13px] ${
                active
                  ? "bg-blue-50 text-blue-700 shadow-sm ring-1 ring-blue-100"
                  : "text-slate-600 hover:bg-white hover:text-slate-900"
              }`}
            >
              {Icon ? (
                <Icon size={15} className={active ? "text-blue-600" : "text-slate-500"} />
              ) : null}
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        }

        return (
          <div
            key={item.id}
            className="relative shrink-0"
            onMouseEnter={() => openDropdown(item.id)}
            onMouseLeave={scheduleClose}
          >
            <button
              ref={(el) => {
                triggerRefs.current[item.id] = el;
              }}
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? `${listId}-${item.id}` : undefined}
              onClick={() => (menuOpen ? setOpenMenuId(null) : openDropdown(item.id))}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-colors sm:px-3 sm:text-[13px] ${
                active
                  ? "bg-blue-50 text-blue-700 shadow-sm ring-1 ring-blue-100"
                  : "text-slate-600 hover:bg-white hover:text-slate-900"
              }`}
            >
              {Icon ? (
                <Icon size={15} className={active ? "text-blue-600" : "text-slate-500"} />
              ) : null}
              <span className="whitespace-nowrap">{item.label}</span>
              <ChevronDownIcon
                className={`text-slate-400 transition-transform duration-200 ${menuOpen ? "rotate-180" : ""}`}
              />
            </button>
          </div>
        );
      })}

      {openItem &&
      menuStyle &&
      typeof document !== "undefined"
        ? createPortal(
            <div
              id={`${listId}-${openItem.id}`}
              onMouseEnter={clearCloseTimer}
              onMouseLeave={scheduleClose}
            >
              <NavDropdownPanel
                item={openItem}
                currentRoute={currentRoute}
                style={menuStyle}
                onSelect={(id) => {
                  goTo(id);
                  setOpenMenuId(null);
                }}
                onMouseEnter={clearCloseTimer}
                onMouseLeave={scheduleClose}
              />
            </div>,
            document.body,
          )
        : null}
    </nav>
  );
}