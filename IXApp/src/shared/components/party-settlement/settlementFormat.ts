/** A date-only value of a settlement row, or '' for the empty date (0001-01-01 / 1900-01-01). */
export const settlementDate = (value: string | null | undefined): string =>
  value && !value.startsWith('0001-') && !value.startsWith('1900-') ? value.slice(0, 10) : '';

export const todayIso = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
};

/** The date two months before `iso`, the default start of Undo settlement's date range. */
export const monthsBefore = (iso: string, months: number): string => {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(year, month - 1 - months, day);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
};

export const settlementMoney = (rtl: boolean) => {
  const format = new Intl.NumberFormat(rtl ? 'ar-SA' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return (value: number) => format.format(value);
};
