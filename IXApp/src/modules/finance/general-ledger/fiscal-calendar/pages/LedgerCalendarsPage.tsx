import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MenuItem, Stack, TextField } from '@mui/material';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { FormDialog } from '@shared/components/dialogs/FormDialog';
import { useNotifications } from '@shared/hooks/useNotifications';
import { useAuth } from '@core/auth/useAuth';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { formatDate } from '@core/utilities/dateUtils';
import { ledgerApi } from '../../ledger/api/ledgerApi';
import {
  fiscalCalendarApi,
  MODULE_ACCESS_FIELDS,
  type FiscalCalendarPeriodRecord,
  type FiscalPeriodStatus,
  type LedgerPeriodAccessLevel,
  type LedgerPeriodModuleAccessRecord,
  type ModuleAccessField,
} from '../api/fiscalCalendarApi';
import {
  FiscalCalendarSelect,
  FiscalYearSelect,
  PERIOD_STATUS_LABELS,
  PERIOD_TYPE_LABELS,
  comparePeriods,
  useFiscalCalendarData,
} from '../components/fiscalCalendarShared';

type PeriodRow = FiscalCalendarPeriodRecord & { id: string };

const MODULE_LABELS: Record<ModuleAccessField, string> = {
  ledgerAccessLevel: 'Ledger',
  taxAccessLevel: 'Sales tax',
  bankAccessLevel: 'Bank',
  custAccessLevel: 'Customer',
  vendAccessLevel: 'Vendor',
  inventAccessLevel: 'Inventory',
};
const ACCESS_LABELS: Record<LedgerPeriodAccessLevel, string> = {
  0: '<All>',
  1: '<None>',
  2: 'User group',
};
/** Statuses a user may set; Year closed is set only by the year-end close. */
const SETTABLE_STATUSES: FiscalPeriodStatus[] = [0, 1, 2];

interface LegalEntityRow {
  id: string;
  legalEntity: string;
  status: FiscalPeriodStatus | null;
  access: LedgerPeriodModuleAccessRecord | null;
}

/**
 * D365 General ledger > Calendars > Ledger calendars (LedgerFiscalCalendarPeriod and
 * LedgerPeriodModuleAccessControl). For each period of the ledger's fiscal calendar it shows the
 * company's period status and which modules may post into it. A permanently closed period never
 * reopens; module access only narrows posting in an open period.
 */
export function LedgerCalendarsPage(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  return <CompanyLedgerCalendars key={company} company={company} />;
}

function CompanyLedgerCalendars({ company }: { company: string }): React.ReactElement {
  const { t } = useAppTranslation();
  const { hasPermission } = useAuth();
  const { notifyError } = useNotifications();
  const { calendars, years, periods } = useFiscalCalendarData();
  const ledger = useQuery({
    queryKey: ['general-ledger', 'ledger', company],
    queryFn: ({ signal }) => ledgerApi.current(signal),
  });
  const ledgerPeriods = useQuery({
    queryKey: ['general-ledger', 'ledger-periods', company],
    queryFn: ({ signal }) => fiscalCalendarApi.ledgerPeriods(signal),
  });
  const moduleAccess = useQuery({
    queryKey: ['general-ledger', 'ledger-period-access', company],
    queryFn: ({ signal }) => fiscalCalendarApi.moduleAccess(signal),
  });
  const [calendarId, setCalendarId] = useState(0);
  const [yearId, setYearId] = useState(0);
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodRow | null>(null);
  const [accessDialog, setAccessDialog] = useState<{
    module: ModuleAccessField | 'all';
    level: LedgerPeriodAccessLevel;
  } | null>(null);
  const canEdit = hasPermission(PERMISSIONS.FISCAL_CALENDAR_EDIT);
  const savingRef = useRef(false);
  const [saving, setSaving] = useState(false);

  // Defaults to the ledger's own calendar and the year that contains today.
  useEffect(() => {
    if (calendarId || !calendars.length) return;
    setCalendarId(ledger.data?.fiscalCalendar || calendars[0].recId);
  }, [calendarId, calendars, ledger.data]);
  const calendarYears = useMemo(
    () =>
      years
        .filter((y) => y.fiscalCalendar === calendarId)
        .sort((a, b) => b.startDate.localeCompare(a.startDate)),
    [calendarId, years]
  );
  useEffect(() => {
    if (calendarYears.some((y) => y.recId === yearId) || !calendarYears.length) return;
    const today = new Date().toISOString().slice(0, 10);
    setYearId(
      (
        calendarYears.find(
          (y) => y.startDate.slice(0, 10) <= today && today <= y.endDate.slice(0, 10)
        ) ?? calendarYears[0]
      ).recId
    );
  }, [calendarYears, yearId]);

  const calendar = calendars.find((x) => x.recId === calendarId);
  const year = years.find((x) => x.recId === yearId);
  const records = useMemo<PeriodRow[]>(
    () =>
      periods
        .filter((p) => p.fiscalCalendarYear === yearId)
        .sort(comparePeriods)
        .map((p) => ({ ...p, id: String(p.recId) })),
    [periods, yearId]
  );

  const ledgerPeriodOf = (period: PeriodRow | null) =>
    period && ledger.data
      ? (ledgerPeriods.data?.find(
          (x) => x.ledger === ledger.data?.recId && x.fiscalCalendarPeriod === period.recId
        ) ?? null)
      : null;
  const current = ledgerPeriodOf(selectedPeriod);
  const currentAccess = current
    ? (moduleAccess.data?.find((x) => x.ledgerFiscalCalendarPeriod === current.recId) ?? null)
    : null;

  const setStatus = async (status: FiscalPeriodStatus) => {
    if (!current || !canEdit || current.status >= 2 || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await fiscalCalendarApi.setPeriodStatus(current.recId, status);
    } catch (error) {
      notifyError(error instanceof Error ? error.message : String(error));
    } finally {
      try {
        await ledgerPeriods.refetch();
      } finally {
        savingRef.current = false;
        setSaving(false);
      }
    }
  };

  const saveAccess = async () => {
    if (!current || !accessDialog || !canEdit || current.status >= 2 || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    const base: LedgerPeriodModuleAccessRecord = currentAccess ?? {
      recId: 0,
      ledgerFiscalCalendarPeriod: current.recId,
      ledgerAccessLevel: 0,
      taxAccessLevel: 0,
      bankAccessLevel: 0,
      custAccessLevel: 0,
      vendAccessLevel: 0,
      inventAccessLevel: 0,
      ledgerUserGroupInfo: '',
      taxUserGroupInfo: '',
      bankUserGroupInfo: '',
      custUserGroupInfo: '',
      vendUserGroupInfo: '',
      inventUserGroupInfo: '',
    };
    const fields = accessDialog.module === 'all' ? MODULE_ACCESS_FIELDS : [accessDialog.module];
    const next = { ...base };
    fields.forEach((field) => {
      next[field] = accessDialog.level;
    });
    try {
      await fiscalCalendarApi.saveModuleAccess(next);
      setAccessDialog(null);
    } catch (error) {
      notifyError(error instanceof Error ? error.message : String(error));
    } finally {
      try {
        await moduleAccess.refetch();
      } finally {
        savingRef.current = false;
        setSaving(false);
      }
    }
  };

  const entityColumns = useMemo<ColumnDef<LegalEntityRow>[]>(
    () => [
      {
        field: 'legalEntity',
        headerName: t('ledgerCalendars.legalEntity', 'Legal entity'),
        width: 120,
      },
      {
        field: 'status',
        headerName: t('ledgerCalendars.periodStatus', 'Period status'),
        width: 170,
        valueGetter: ({ row }) =>
          row.status === null
            ? ''
            : t(`ledgerCalendars.statuses.${row.status}`, PERIOD_STATUS_LABELS[row.status]),
      },
      ...MODULE_ACCESS_FIELDS.map<ColumnDef<LegalEntityRow>>((field) => ({
        field,
        headerName: t(`ledgerCalendars.modules.${field}`, MODULE_LABELS[field]),
        width: 120,
        valueGetter: ({ row }) => {
          const level = row.access?.[field] ?? 0;
          return t(`ledgerCalendars.access.${level}`, ACCESS_LABELS[level]);
        },
      })),
    ],
    [t]
  );

  const config = useMemo<EnterpriseListDetailsConfig<PeriodRow>>(
    () => ({
      recordTableName: 'LedgerFiscalCalendarPeriod',
      filterStorageKey: 'ledger-calendars',
      readOnly: true,
      interactionLocked: saving,
      dataSource: { type: 'controlled', records, onRecordsChange: () => undefined },
      createRecord: () => records[0],
      onSelectionChange: setSelectedPeriod,
      getPrimaryText: (x) => x.name,
      getSecondaryText: (x) => `${formatDate(x.startDate)} – ${formatDate(x.endDate)}`,
      matchesSearch: (x, q) => x.name.toLowerCase().includes(q.trim().toLowerCase()),
      getValues: () => ({}),
      setValues: (x) => x,
      headerFields: [
        {
          id: 'calendar',
          width: 180,
          label: t('fiscalCalendars.calendar', 'Calendar'),
          sectionTitle: t('ledgerCalendars.calendarGroup', 'Calendar'),
          type: 'display',
          column: 1,
          getValue: () => calendar?.calendarId ?? '',
          setValue: (x) => x,
        },
        {
          id: 'description',
          label: t('fiscalCalendars.description', 'Description'),
          type: 'display',
          column: 1,
          getValue: () => calendar?.description ?? '',
          setValue: (x) => x,
        },
        {
          id: 'startDate',
          width: 140,
          label: t('fiscalCalendars.startDate', 'Start date'),
          sectionTitle: t('fiscalCalendars.fiscalYear', 'Fiscal year'),
          type: 'display',
          column: 2,
          getValue: () => formatDate(year?.startDate),
          setValue: (x) => x,
        },
        {
          id: 'endDate',
          label: t('fiscalCalendars.endDate', 'End date'),
          type: 'display',
          column: 2,
          getValue: () => formatDate(year?.endDate),
          setValue: (x) => x,
        },
        {
          id: 'type',
          width: 190,
          label: t('fiscalCalendars.type', 'Type'),
          sectionTitle: t('ledgerCalendars.fiscalPeriod', 'Fiscal period'),
          type: 'display',
          column: 3,
          getValue: (x) =>
            x ? t(`fiscalCalendars.periodTypes.${x.type}`, PERIOD_TYPE_LABELS[x.type]) : '',
          setValue: (x) => x,
        },
      ],
      sections: ({ record }) => {
        const ledgerPeriod = ledgerPeriodOf(record);
        const access = ledgerPeriod
          ? (moduleAccess.data?.find((x) => x.ledgerFiscalCalendarPeriod === ledgerPeriod.recId) ??
            null)
          : null;
        const rows: LegalEntityRow[] = [
          {
            id: company ?? 'company',
            legalEntity: company ?? '',
            status: ledgerPeriod?.status ?? null,
            access,
          },
        ];
        const closed = !ledgerPeriod || ledgerPeriod.status >= 2;
        return [
          {
            id: 'legal-entities',
            title: t('ledgerCalendars.legalEntities', 'Legal entities'),
            defaultExpanded: true,
            commands: [
              {
                id: 'update-status',
                label: t('ledgerCalendars.commands.updateStatus', 'Update period status'),
                disabled: !canEdit || closed || saving,
                items: SETTABLE_STATUSES.map((status) => ({
                  id: `status-${status}`,
                  label: t(`ledgerCalendars.statuses.${status}`, PERIOD_STATUS_LABELS[status]),
                  disabled: saving || !canEdit || closed || status === ledgerPeriod?.status,
                  onClick: () => void setStatus(status),
                })),
              },
              {
                id: 'update-access',
                label: t('ledgerCalendars.commands.updateAccess', 'Update module access'),
                disabled: !canEdit || closed || saving,
                onClick: () => setAccessDialog({ module: 'all', level: 0 }),
              },
            ],
            content: (
              <DataGrid
                rows={rows}
                columns={entityColumns}
                height={490}
                showCellBorders={false}
                showColumnBorders={false}
                hideToolbar
                hideSidebar
                hideFooter
                storageKey="general-ledger.ledger-calendar-entities"
              />
            ),
          },
        ];
      },
      permissions: { view: PERMISSIONS.FISCAL_CALENDAR_VIEW },
      presentation: {
        mode: 'list',
        listInitiallyVisible: true,
        listWidth: 240,
        headerContent: (
          <Stack spacing={1.5} sx={{ px: 1, pb: 1 }}>
            <FiscalCalendarSelect
              calendars={calendars}
              value={calendarId}
              onChange={setCalendarId}
            />
            <FiscalYearSelect years={calendarYears} value={yearId} onChange={setYearId} />
          </Stack>
        ),
      },
    }),
    // ledgerPeriodOf/setStatus read the query results listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      calendar,
      calendarId,
      calendarYears,
      calendars,
      canEdit,
      company,
      entityColumns,
      ledger.data,
      ledgerPeriods.data,
      moduleAccess.data,
      records,
      selectedPeriod,
      saving,
      t,
      year,
      yearId,
    ]
  );

  return (
    <>
      <ListDetailsPage
        variant="enterprise"
        title={t('ledgerCalendars.title', 'Ledger calendars')}
        config={config}
      />
      <FormDialog
        open={Boolean(accessDialog)}
        onClose={() => !saving && setAccessDialog(null)}
        submitting={saving}
        submitDisabled={!canEdit || !current || current.status >= 2}
        title={t('ledgerCalendars.commands.updateAccess', 'Update module access')}
        onSubmit={() => void saveAccess()}
        submitLabel={t('common.ok', 'OK')}
        cancelLabel={t('common.cancel', 'Cancel')}
        maxWidth="xs"
        fullWidth
      >
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            disabled={saving}
            select
            size="small"
            label={t('ledgerCalendars.module', 'Module')}
            value={accessDialog?.module ?? 'all'}
            onChange={(e) =>
              accessDialog &&
              setAccessDialog({
                ...accessDialog,
                module: e.target.value as ModuleAccessField | 'all',
              })
            }
          >
            <MenuItem value="all">{t('ledgerCalendars.allModules', 'All modules')}</MenuItem>
            {MODULE_ACCESS_FIELDS.map((field) => (
              <MenuItem key={field} value={field}>
                {t(`ledgerCalendars.modules.${field}`, MODULE_LABELS[field])}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            disabled={saving}
            select
            size="small"
            label={t('ledgerCalendars.accessLevel', 'Access level')}
            value={accessDialog?.level ?? 0}
            onChange={(e) =>
              accessDialog &&
              setAccessDialog({
                ...accessDialog,
                level: Number(e.target.value) as LedgerPeriodAccessLevel,
              })
            }
          >
            <MenuItem value={0}>{t('ledgerCalendars.access.0', ACCESS_LABELS[0])}</MenuItem>
            <MenuItem value={1}>{t('ledgerCalendars.access.1', ACCESS_LABELS[1])}</MenuItem>
          </TextField>
        </Stack>
      </FormDialog>
    </>
  );
}
