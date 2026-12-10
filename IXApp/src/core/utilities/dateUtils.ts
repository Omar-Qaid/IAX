export function formatDate(dateString?: string | null): string {
  if (!dateString) return '-';
  try {
    // A date-only or unzoned value is a calendar date: never shift it through UTC.
    const calendarDate = /^(\d{4}-\d{2}-\d{2})(T[\d:.]+)?$/.exec(dateString);
    if (calendarDate) return calendarDate[1];
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toISOString().split('T')[0] || dateString;
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString?: string | null): string {
  if (!dateString) return '-';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toISOString().replace('T', ' ').substring(0, 16);
  } catch {
    return dateString;
  }
}

/**
 * The user's local calendar date as `yyyy-MM-dd`, the value every date-only field and `asOf`
 * query defaults to. Not `toISOString()`, which gives the UTC date and is a day off near midnight
 * for users east or west of UTC.
 */
export function todayIsoDate(now: Date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
