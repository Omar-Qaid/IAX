import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { MenuItem, TextField } from '@mui/material';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import {
  fiscalCalendarApi,
  type FiscalCalendarRecord,
  type FiscalCalendarYearRecord,
  type FiscalPeriodStatus,
  type FiscalPeriodType,
} from '../api/fiscalCalendarApi';

export const PERIOD_TYPE_LABELS: Record<FiscalPeriodType, string> = {
  0: 'Operating',
  1: 'Opening',
  2: 'Closing',
  3: 'Adjustment',
};

export const PERIOD_STATUS_LABELS: Record<FiscalPeriodStatus, string> = {
  0: 'Open',
  1: 'On hold',
  2: 'Permanently closed',
  3: 'Year closed',
};

/** D365 period order: by start date, the opening period first and the closing period last. */
const PERIOD_TYPE_ORDER: Record<FiscalPeriodType, number> = { 1: 0, 0: 1, 3: 2, 2: 3 };
export const comparePeriods = (
  a: { startDate: string; type: FiscalPeriodType },
  b: { startDate: string; type: FiscalPeriodType }
) =>
  a.startDate.slice(0, 10).localeCompare(b.startDate.slice(0, 10)) ||
  PERIOD_TYPE_ORDER[a.type] - PERIOD_TYPE_ORDER[b.type];

/** Calendars, years and periods shared by the Fiscal calendars and Ledger calendars pages. */
export function useFiscalCalendarData() {
  const company = useCompanyStore((state) => state.currentCompany);
  const calendars = useQuery({
    queryKey: ['general-ledger', 'fiscal-calendars', company],
    queryFn: ({ signal }) => fiscalCalendarApi.calendars(signal),
  });
  const years = useQuery({
    queryKey: ['general-ledger', 'fiscal-years', company],
    queryFn: ({ signal }) => fiscalCalendarApi.years(signal),
  });
  const periods = useQuery({
    queryKey: ['general-ledger', 'fiscal-periods', company],
    queryFn: ({ signal }) => fiscalCalendarApi.periods(signal),
  });
  return {
    calendars: calendars.data ?? [],
    years: years.data ?? [],
    periods: periods.data ?? [],
    loading: calendars.isLoading || years.isLoading || periods.isLoading,
    refresh: async () => {
      await Promise.all([calendars.refetch(), years.refetch(), periods.refetch()]);
    },
  };
}

interface SelectProps<T> {
  label: string;
  rows: T[];
  value: number;
  onChange: (recId: number) => void;
  text: (row: T) => string;
}

function RecIdSelect<T extends { recId: number }>({
  label,
  rows,
  value,
  onChange,
  text,
}: SelectProps<T>) {
  return (
    <TextField
      select
      size="small"
      fullWidth
      label={label}
      value={rows.some((x) => x.recId === value) ? value : ''}
      onChange={(event) => onChange(Number(event.target.value))}
    >
      {rows.map((row) => (
        <MenuItem key={row.recId} value={row.recId}>
          {text(row)}
        </MenuItem>
      ))}
    </TextField>
  );
}

/** The Calendar filter above the list pane, as D365 places it on the calendar forms. */
export function FiscalCalendarSelect(props: {
  calendars: FiscalCalendarRecord[];
  value: number;
  onChange: (recId: number) => void;
}): React.ReactElement {
  const { t } = useAppTranslation();
  return (
    <RecIdSelect
      label={t('fiscalCalendars.calendar', 'Calendar')}
      rows={props.calendars}
      value={props.value}
      onChange={props.onChange}
      text={(x) => x.calendarId}
    />
  );
}

/** The Fiscal year filter of the Ledger calendars list pane. */
export function FiscalYearSelect(props: {
  years: FiscalCalendarYearRecord[];
  value: number;
  onChange: (recId: number) => void;
}): React.ReactElement {
  const { t } = useAppTranslation();
  return (
    <RecIdSelect
      label={t('fiscalCalendars.fiscalYear', 'Fiscal year')}
      rows={props.years}
      value={props.value}
      onChange={props.onChange}
      text={(x) => x.name}
    />
  );
}
