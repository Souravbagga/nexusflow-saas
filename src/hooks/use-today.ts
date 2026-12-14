"use client";

import { useSyncExternalStore } from "react";
import { localToday } from "@/lib/format/date";

const subscribe = () => () => {};

/**
 * Today's date (YYYY-MM-DD) in the browser's time zone, or null during server
 * rendering. "Overdue" depends on where the user is, so it is only decided in
 * the browser, which also avoids hydration mismatches.
 */
export function useToday(): string | null {
  return useSyncExternalStore(subscribe, localToday, () => null);
}
