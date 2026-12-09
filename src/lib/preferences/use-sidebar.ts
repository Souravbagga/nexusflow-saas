"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { SIDEBAR_STORAGE_KEY } from "./script";

/*
 * The source of truth is the data-sidebar attribute on <html>, which the
 * inline preferences script sets before paint. Layout widths react to it via
 * the `sidebar-collapsed:` Tailwind variant, so the server never needs to know.
 */

function isCollapsed() {
  return document.documentElement.dataset.sidebar === "collapsed";
}

function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-sidebar"],
  });
  return () => observer.disconnect();
}

export function setSidebarCollapsed(collapsed: boolean) {
  const root = document.documentElement;
  if (collapsed) root.dataset.sidebar = "collapsed";
  else delete root.dataset.sidebar;
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? "collapsed" : "expanded");
  } catch {
    // ignore
  }
}

export function useSidebar() {
  const collapsed = useSyncExternalStore(subscribe, isCollapsed, () => false);
  const toggle = useCallback(() => setSidebarCollapsed(!isCollapsed()), []);
  return { collapsed, toggle };
}

/** "[" toggles the sidebar, unless the user is typing. */
export function useSidebarShortcut() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "[" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }
      event.preventDefault();
      setSidebarCollapsed(!isCollapsed());
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
