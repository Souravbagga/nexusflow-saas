"use client";

import { Check } from "lucide-react";
import { themeOptions } from "@/components/layout/theme-menu";
import type { ThemePreference } from "@/lib/preferences/script";
import { useTheme } from "@/lib/preferences/use-theme";
import { cn } from "@/lib/utils";

/*
 * Fixed preview colours (not theme tokens), so each tile always shows its own
 * theme, whatever the current one is.
 */
const palettes = {
  dark: { bg: "#0b0b0e", side: "#08080a", line: "#2a2a33", text: "#3a3a45", accent: "#7c6cff" },
  light: { bg: "#fafafb", side: "#f0f0f3", line: "#e2e2e8", text: "#d0d0d8", accent: "#5b4be8" },
} as const;

function MiniWindow({ palette }: { palette: (typeof palettes)[keyof typeof palettes] }) {
  return (
    <div className="flex h-full w-full" style={{ background: palette.bg }}>
      <div className="flex w-[30%] flex-col gap-1.5 p-2" style={{ background: palette.side }}>
        <span className="h-1.5 w-3/4 rounded-full" style={{ background: palette.accent }} />
        <span className="h-1.5 w-full rounded-full" style={{ background: palette.text }} />
        <span className="h-1.5 w-2/3 rounded-full" style={{ background: palette.text }} />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-2">
        <span className="h-2 w-1/2 rounded-full" style={{ background: palette.text }} />
        <span className="h-6 w-full rounded-sm border" style={{ borderColor: palette.line }} />
        <span className="h-6 w-full rounded-sm border" style={{ borderColor: palette.line }} />
      </div>
    </div>
  );
}

function Preview({ value }: { value: ThemePreference }) {
  if (value !== "system") return <MiniWindow palette={palettes[value]} />;
  // System: light and dark side by side, split diagonally.
  return (
    <div className="relative h-full w-full">
      <MiniWindow palette={palettes.light} />
      <div className="absolute inset-0 [clip-path:polygon(100%_0,100%_100%,0_100%)]">
        <MiniWindow palette={palettes.dark} />
      </div>
    </div>
  );
}

export function ThemePicker() {
  const { theme, setTheme } = useTheme();

  return (
    <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-2 sm:gap-3">
      {themeOptions.map(({ value, label, icon: Icon }) => {
        const selected = theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setTheme(value)}
            className={cn(
              "group flex flex-col overflow-hidden rounded-lg border text-left transition-colors outline-none",
              "focus-visible:ring-3 focus-visible:ring-ring/50",
              selected ? "border-primary ring-1 ring-primary" : "hover:border-border-strong",
            )}
          >
            <span className="block aspect-[16/9] w-full overflow-hidden border-b">
              <Preview value={value} />
            </span>
            <span className="flex items-center gap-1.5 px-2 py-2 text-xs font-medium sm:gap-2 sm:px-3 sm:text-[13px]">
              <Icon className="hidden size-3.5 text-subtle sm:block" />
              {label}
              {selected ? <Check className="ml-auto size-3.5 text-primary" /> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
