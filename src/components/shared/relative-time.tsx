"use client";

import { useSyncExternalStore } from "react";

const subscribeMinute = (callback: () => void) => {
  const timer = setInterval(callback, 60_000);
  return () => clearInterval(timer);
};

const absolute = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
const serverFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

function describe(iso: string, now: number) {
  // A clock slightly ahead on the server must never read "in 2 minutes".
  const seconds = Math.min(0, Math.round((new Date(iso).getTime() - now) / 1000));
  const abs = Math.abs(seconds);
  if (abs < 45) return "just now";
  if (abs < 3600) return relative.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return relative.format(Math.round(seconds / 3600), "hour");
  if (abs < 7 * 86400) return relative.format(Math.round(seconds / 86400), "day");
  return absolute.format(new Date(iso));
}

/**
 * "5 minutes ago" in the browser (local time zone, updates every minute).
 * The server renders a plain UTC date so the first paint never mismatches.
 */
export function RelativeTime({ iso, className }: { iso: string; className?: string }) {
  const text = useSyncExternalStore(
    subscribeMinute,
    () => describe(iso, Math.floor(Date.now() / 60_000) * 60_000),
    () => serverFormat.format(new Date(iso)),
  );
  return (
    <time dateTime={iso} title={absolute.format(new Date(iso))} className={className} suppressHydrationWarning>
      {text}
    </time>
  );
}
