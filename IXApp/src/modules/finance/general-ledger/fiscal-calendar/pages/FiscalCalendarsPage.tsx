import React, { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Box, Stack, TextField } from '@mui/material';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { DetailValues, EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { FormDialog } from '@shared/components/dialogs/FormDialog';
import { ConfirmationDialog } from '@shared/components/dialogs/ConfirmationDialog';
import { useNotifications } from '@shared/hooks/useNotifications';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { formatDate } from '@core/utilities/dateUtils';
import {
  fiscalCalendarApi,
  type FiscalCalendarPeriodRecord,
  type FiscalCalendarYearRecord,
} from '../api/fiscalCalendarApi';
import {
  FiscalCalendarSelect,
  PERIOD_TYPE_LABELS,
  comparePeriods,
  useFiscalCalendarData,
} from '../components/fiscalCalendarShared';

interface YearRow extends FiscalCalendarYearRecord {
  id: string;
  /** Only used when the year is created: months per operating period. */
  periodLengthMonths: number;
}

const MONTH_NAMES = [
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
];
const dateOnly = (value: string) => (value ? value.slice(0, 10) : '');

/**
 * D365 General ledger > Calendars > Fiscal calendars (FiscalCalendar, FiscalCalendarYear,
 * FiscalCalendarPeriod). The years of the selected calendar are listed; New year creates the
 * year with its opening period, one operating period per period length and a closing period.
 * A year with posted entries cannot be deleted.
 */
export function FiscalCalendarsPage(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  return <CompanyFiscalCalendars key={company} company={company} />;
}

function CompanyFiscalCalendars({ company }: { company: string }): React.ReactElement {
  const { t } = useAppTranslation();
  const queryClient = useQueryClient();
  const { notifyError, notifySuccess } = useNotifications();
  const { calendars, years, periods, refresh } = useFiscalCalendarData();
  const [calendarId, setCalendarId] = useState<number>(0);
  const [newCalendar, setNewCalendar] = useState<{
    calendarId: string;
    description: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const calendar = calendars.find((x) => x.recId === calendarId) ?? null;
  const key = `fiscal-calendar-years-${company}-${calendarId}`;

  useEffect(() => {
    if (!calendar && calendars.length) setCalendarId(calendars[0].recId);
  }, [calendar, calendars]);

  const reload = async () => {
    await Promise.all([
      refresh(),
      queryClient.invalidateQueries({ queryKey: ['list-details', key] }),
    ]);
  };

  const periodColumns = useMemo<ColumnDef<FiscalCalendarPeriodRecord & { id: string }>[]>(
    () => [
      { field: 'name', headerName: t('fiscalCalendars.periodName', 'Period name'), width: 150 },
      {
        field: 'type',
        headerName: t('fiscalCalendars.type', 'Type'),
        width: 120,
        valueGetter: ({ row }) =>
          t(`fiscalCalendars.periodTypes.${row.type}`, PERIOD_TYPE_LABELS[row.type]),
      },
      {
        field: 'startDate',
        headerName: t('fiscalCalendars.startDate', 'Start date'),
        width: 120,
        valueGetter: ({ row }) => formatDate(row.startDate),
      },
      {
        field: 'endDate',
        headerName: t('fiscalCalendars.endDate', 'End date'),
        width: 120,
        valueGetter: ({ row }) => formatDate(row.endDate),
      },
      {
        field: 'shortName',
        headerName: t('fiscalCalendars.shortName', 'Short name'),
        width: 110,
        editable: true,
      },
      {
        field: 'month',
        headerName: t('fiscalCalendars.month', 'Month'),
        width: 100,
        valueGetter: ({ row }) =>
          row.month ? t(`fiscalCalendars.months.${row.month}`, MONTH_NAMES[row.month - 1]) : '',
      },
      {
        field: 'quarter',
        headerName: t('fiscalCalendars.quarter', 'Quarter'),
        width: 100,
        valueGetter: ({ row }) =>
          row.quarter ? `${t('fiscalCalendars.quarter', 'Quarter')} ${row.quarter}` : '',
      },
    ],
    [t]
  );

  const config = useMemo<EnterpriseListDetailsConfig<YearRow>>(
    () => ({
      recordTableName: 'FiscalCalendarYear',
      getAuditRecordId: (x) => x.recId,
      filterStorageKey: 'fiscal-calendars',
      dataSource: {
        type: 'remote',
        key,
        load: async (signal) =>
          (await fiscalCalendarApi.years(signal))
            .filter((x) => x.fiscalCalendar === calendarId)
            .sort((a, b) => b.startDate.localeCompare(a.startDate))
            .map((x) => ({ ...x, id: String(x.recId), periodLengthMonths: 1 })),
        create: async (x) => {
          await fiscalCalendarApi.createYear({
            fiscalCalendar: calendarId,
            name: x.name.trim(),
            startDate: x.startDate,
            endDate: x.endDate,
            periodLengthMonths: x.periodLengthMonths,
          });
          await refresh();
          return x;
        },
        update: async (x) => {
          await fiscalCalendarApi.renameYear(x, x.name.trim());
          return x;
        },
        delete: async (x) => {
          await fiscalCalendarApi.deleteYear(x.recId);
          await refresh();
        },
      },
      createRecord: () => {
        const last = years
          .filter((y) => y.fiscalCalendar === calendarId)
          .map((y) => y.endDate)
          .sort()
          .at(-1);
        const start = last
          ? new Date(new Date(last.slice(0, 10)).getTime() + 86400000)
          : new Date(new Date().getFullYear(), 0, 1);
        const end = new Date(start.getFullYear() + 1, start.getMonth(), start.getDate() - 1);
        const iso = (d: Date) =>
          `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        return {
          id: `new-${crypto.randomUUID()}`,
          recId: 0,
          fiscalCalendar: calendarId,
          name: String(start.getFullYear()),
          startDate: iso(start),
          endDate: iso(end),
          periodLengthMonths: 1,
        };
      },
      getPrimaryText: (x) => x.name,
      getSecondaryText: (x) => `${formatDate(x.startDate)} – ${formatDate(x.endDate)}`,
      matchesSearch: (x, q) => x.name.toLowerCase().includes(q.trim().toLowerCase()),
      getValues: (x) =>
        ({
          name: x.name,
          startDate: dateOnly(x.startDate),
          endDate: dateOnly(x.endDate),
          periodLengthMonths: String(x.periodLengthMonths),
        }) as DetailValues,
      setValues: (x, v) => ({
        ...x,
        name: String(v.name ?? ''),
        startDate: x.recId ? x.startDate : String(v.startDate ?? ''),
        endDate: x.recId ? x.endDate : String(v.endDate ?? ''),
        periodLengthMonths: Number(v.periodLengthMonths) || 1,
      }),
      headerFields: [
        {
          id: 'calendar',
          width: 90,
          label: t('fiscalCalendars.calendar', 'Calendar'),
          type: 'display',
          disabled: true,
          getValue: () => calendar?.calendarId ?? '',
          setValue: (x) => x,
        },
        {
          id: 'description',
          width: 190,
          label: t('fiscalCalendars.description', 'Description'),
          type: 'display',
          disabled: true,
          getValue: () => calendar?.description ?? '',
          setValue: (x) => x,
        },
      ],
      sections: ({ record }) => {
        const rows = periods
          .filter((p) => p.fiscalCalendarYear === record.recId)
          .sort(comparePeriods)
          .map((p) => ({ ...p, id: String(p.recId) }));
        return [
          {
            id: 'year',
            title: t('fiscalCalendars.fiscalYear', 'Fiscal year'),
            defaultExpanded: true,
            groups: [
              {
                id: 'year',
                columns: 4,
                width: 900,
                fields: [
                  {
                    name: 'name',
                    label: t('fiscalCalendars.fiscalYear', 'Fiscal year'),
                    type: 'text',
                  },
                  {
                    name: 'startDate',
                    label: t('fiscalCalendars.startDate', 'Start date'),
                    type: 'date',
                    disabled: record.recId > 0,
                  },
                  {
                    name: 'endDate',
                    label: t('fiscalCalendars.endDate', 'End date'),
                    type: 'date',
                    disabled: record.recId > 0,
                  },
                  ...(record.recId
                    ? []
                    : [
                        {
                          name: 'periodLengthMonths',
                          label: t('fiscalCalendars.periodLength', 'Period length (months)'),
                          type: 'select' as const,
                          options: [1, 3, 6, 12].map((n) => ({
                            value: String(n),
                            label: String(n),
                          })),
                        },
                      ]),
                ],
              },
            ],
          },
          {
            id: 'periods',
            title: t('fiscalCalendars.periods', 'Periods'),
            defaultExpanded: true,
            content: record.recId ? (
              <DataGrid
                rows={rows}
                columns={periodColumns}
                height={460}
                showCellBorders={false}
                showColumnBorders={false}
                hideToolbar
                hideSidebar
                hideFooter
                storageKey="general-ledger.fiscal-periods"
                onRowSave={async (values) => {
                  const period = rows.find((p) => p.recId === values.recId);
                  if (!period) return;
                  await fiscalCalendarApi.updatePeriod({
                    ...period,
                    shortName: String(values.shortName ?? ''),
                  });
                  await refresh();
                }}
              />
            ) : null,
          },
        ];
      },
      commands: [
        {
          id: 'new-calendar',
          label: t('fiscalCalendars.commands.newCalendar', 'New calendar'),
          onClick: () => setNewCalendar({ calendarId: '', description: '' }),
        },
        {
          id: 'delete-calendar',
          label: t('fiscalCalendars.commands.deleteCalendar', 'Delete calendar'),
          disabled: !calendar,
          onClick: () => setDeleting(true),
        },
      ],
      crud: {
        newLabel: t('fiscalCalendars.commands.newYear', 'New year'),
        deleteLabel: t('fiscalCalendars.commands.deleteYear', 'Delete year'),
      },
      permissions: {
        view: PERMISSIONS.FISCAL_CALENDAR_VIEW,
        create: PERMISSIONS.FISCAL_CALENDAR_CREATE,
        edit: PERMISSIONS.FISCAL_CALENDAR_EDIT,
        delete: PERMISSIONS.FISCAL_CALENDAR_DELETE,
      },
      validate: (x) => {
        const errors: Record<string, string> = {};
        if (!calendarId)
          errors.calendar = t('fiscalCalendars.validation.calendar', 'Select a calendar first.');
        if (!x.name.trim())
          errors.name = t('fiscalCalendars.validation.name', 'Fiscal year is required.');
        if (!x.startDate || !x.endDate || x.endDate < x.startDate)
          errors.endDate = t(
            'fiscalCalendars.validation.dates',
            'End date must be after the start date.'
          );
        return errors;
      },
      presentation: {
        mode: 'list',
        listInitiallyVisible: true,
        listWidth: 240,
        headerContent: (
          <Box sx={{ px: 1, pb: 1 }}>
            <FiscalCalendarSelect
              calendars={calendars}
              value={calendarId}
              onChange={setCalendarId}
            />
          </Box>
        ),
      },
    }),
    // refresh/reload only touch stable query handles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [calendar, calendarId, calendars, key, periodColumns, periods, t, years]
  );

  const saveCalendar = async () => {
    if (!newCalendar) return;
    try {
      const created = await fiscalCalendarApi.createCalendar(
        newCalendar.calendarId.trim(),
        newCalendar.description.trim()
      );
      setNewCalendar(null);
      await reload();
      setCalendarId(created.recId);
      notifySuccess(t('fiscalCalendars.calendarCreated', 'The calendar was created.'));
    } catch (error) {
      notifyError(error instanceof Error ? error.message : String(error));
    }
  };

  const deleteCalendar = async () => {
    if (!calendar) return;
    try {
      await fiscalCalendarApi.deleteCalendar(calendar.recId);
      setDeleting(false);
      setCalendarId(0);
      await reload();
    } catch (error) {
      setDeleting(false);
      notifyError(error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <>
      <ListDetailsPage
        variant="enterprise"
        title={t('fiscalCalendars.title', 'Fiscal calendars')}
        config={config}
      />
      <FormDialog
        open={Boolean(newCalendar)}
        onClose={() => setNewCalendar(null)}
        title={t('fiscalCalendars.commands.newCalendar', 'New calendar')}
        onSubmit={() => void saveCalendar()}
        submitLabel={t('common.ok', 'OK')}
        cancelLabel={t('common.cancel', 'Cancel')}
        submitDisabled={!newCalendar?.calendarId.trim()}
        maxWidth="xs"
        fullWidth
      >
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            size="small"
            label={t('fiscalCalendars.calendar', 'Calendar')}
            value={newCalendar?.calendarId ?? ''}
            slotProps={{ htmlInput: { maxLength: 10 } }}
            onChange={(e) =>
              newCalendar &&
              setNewCalendar({ ...newCalendar, calendarId: e.target.value.toUpperCase() })
            }
          />
          <TextField
            size="small"
            label={t('fiscalCalendars.description', 'Description')}
            value={newCalendar?.description ?? ''}
            onChange={(e) =>
              newCalendar && setNewCalendar({ ...newCalendar, description: e.target.value })
            }
          />
        </Stack>
      </FormDialog>
      <ConfirmationDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        onConfirm={() => void deleteCalendar()}
        severity="warning"
        title={t('fiscalCalendars.commands.deleteCalendar', 'Delete calendar')}
        message={t('fiscalCalendars.deleteCalendarMessage', {
          defaultValue:
            'Delete calendar {{calendar}}? A calendar used by a ledger or with fiscal years cannot be deleted.',
          calendar: calendar?.calendarId ?? '',
        })}
        confirmLabel={t('common.delete', 'Delete')}
        cancelLabel={t('common.cancel', 'Cancel')}
      />
    </>
  );
}
