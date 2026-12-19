import { useCallback, useEffect, useMemo, useState } from "react";
import { getSidebarSections, signOutItem } from "../../data/navigation";
import { useRouter } from "../../context/RouterContext";

export function useAppNavigation({ onNavigate } = {}) {
  const { currentRoute, navigate, userRole, logout } = useRouter();
  const sections = getSidebarSections(userRole);
  const [openSubmenus, setOpenSubmenus] = useState({});

  const submenuParentByRoute = useMemo(() => {
    const parentMap = {};
    sections
      .flatMap((section) => section.items)
      .forEach((item) => {
        (item.children || []).forEach((child) => {
          parentMap[child.id] = item.id;
        });
      });
    return parentMap;
  }, [sections]);

  useEffect(() => {
    const parentId = submenuParentByRoute[currentRoute];
    if (!parentId) {
      setOpenSubmenus({});
      return;
    }
    setOpenSubmenus({ [parentId]: true });
  }, [currentRoute, submenuParentByRoute]);

  const isItemActive = useCallback(
    (item) => {
      const childIds = (item.children || []).map((c) => c.id);
      return currentRoute === item.id || childIds.includes(currentRoute);
    },
    [currentRoute],
  );

  const goTo = useCallback(
    (routeId) => {
      navigate(routeId);
      onNavigate?.();
    },
    [navigate, onNavigate],
  );

  const toggleSubmenu = useCallback((itemId) => {
    setOpenSubmenus((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  }, []);

  const handleItemClick = useCallback(
    (item, isChild = false) => {
      if (item.children && !isChild) {
        toggleSubmenu(item.id);
        return;
      }
      goTo(item.id);
    },
    [goTo, toggleSubmenu],
  );

  const handleSignOut = useCallback(() => {
    logout();
    onNavigate?.();
  }, [logout, onNavigate]);

  return {
    sections,
    signOutItem,
    currentRoute,
    openSubmenus,
    isItemActive,
    handleItemClick,
    handleSignOut,
    goTo,
    toggleSubmenu,
  };
}