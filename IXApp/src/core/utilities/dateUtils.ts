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
