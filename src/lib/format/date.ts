/*
 * Calendar dates (YYYY-MM-DD, no time zone) are formatted in UTC, so the
 * server and the browser always print the same day.
 */

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const longDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function parseDate(value: string) {
  return new Date(`${value}T00:00:00Z`);
}

/** "Jan 5" in the current year, "Jan 5, 2027" otherwise. */
export function formatDate(value: string, currentYear?: number): string {
  const date = parseDate(value);
  return date.getUTCFullYear() === currentYear ? shortDate.format(date) : longDate.format(date);
}

/** "Jan 5 – Mar 2, 2027", "From Jan 5, 2027", "Due Mar 2, 2027", or null. */
export function formatDateRange(start: string | null, end: string | null): string | null {
  if (start && end) {
    const sameYear = parseDate(start).getUTCFullYear() === parseDate(end).getUTCFullYear();
    return `${sameYear ? shortDate.format(parseDate(start)) : formatDate(start)} – ${formatDate(end)}`;
  }
  if (start) return `From ${formatDate(start)}`;
  if (end) return `Due ${formatDate(end)}`;
  return null;
}

/** Today as YYYY-MM-DD in the user's own time zone. */
export function localToday(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}
