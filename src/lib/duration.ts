/** Whole months between two ISO dates (YYYY-MM-DD). */
export function monthsBetween(start: string, now: Date = new Date()): number {
  const s = new Date(start + "T00:00:00");
  let m = (now.getFullYear() - s.getFullYear()) * 12 + (now.getMonth() - s.getMonth());
  if (now.getDate() < s.getDate()) m -= 1;
  return Math.max(0, m);
}

/** e.g. "3 yrs 11 mos" */
export function formatDuration(start: string, now: Date = new Date()): string {
  const total = monthsBetween(start, now);
  const y = Math.floor(total / 12);
  const mo = total % 12;
  const parts: string[] = [];
  if (y) parts.push(`${y} ${y === 1 ? "yr" : "yrs"}`);
  if (mo || !y) parts.push(`${mo} ${mo === 1 ? "mo" : "mos"}`);
  return parts.join(" ");
}

export function formatMonth(iso: string): string {
  // Format without Date so server and client always render identical experience dates.
  return formatPostDate(iso);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2025-02" or "2025-02-14" → "Feb 2025" (timezone-free, same on server and client). */
export function formatPostDate(date: string): string {
  const [y, m, d] = date.split("-");
  if (!y) return "";
  const mon = m ? MONTHS[Number(m) - 1] : undefined;
  return [d ? String(Number(d)) : "", mon ?? "", y].filter(Boolean).join(" ");
}
