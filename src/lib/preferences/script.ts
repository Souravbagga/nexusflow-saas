/**
 * UI preferences that must be applied before first paint.
 *
 * Why an inline script instead of a provider library?
 * With Cache Components, reading cookies in the root layout would make every
 * route dynamic. Instead the server always renders the defaults (dark theme,
 * expanded sidebar) and this tiny script, inlined in <head>, corrects the
 * <html> element from localStorage before the browser paints. No flash, no
 * hydration mismatch, no dependency.
 */

export const THEME_STORAGE_KEY = "nf-theme";
export const SIDEBAR_STORAGE_KEY = "nf-sidebar";

export const THEMES = ["dark", "light", "system"] as const;
export type ThemePreference = (typeof THEMES)[number];
export type ResolvedTheme = Exclude<ThemePreference, "system">;

export const DEFAULT_THEME: ThemePreference = "dark";

export const preferencesScript = `(function(){try{
var d=document.documentElement,t=localStorage.getItem("${THEME_STORAGE_KEY}")||"${DEFAULT_THEME}";
if(t==="system")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
d.classList.remove("dark","light");d.classList.add(t==="light"?"light":"dark");
if(localStorage.getItem("${SIDEBAR_STORAGE_KEY}")==="collapsed")d.setAttribute("data-sidebar","collapsed");
}catch(e){}})()`;
