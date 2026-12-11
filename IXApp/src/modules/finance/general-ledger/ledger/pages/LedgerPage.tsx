import { FOUNDATION_ROUTE_PATHS } from '@modules/finance/foundation/routes/foundationRoutePaths';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Autocomplete, TextField } from '@mui/material';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { DetailValues, EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { useNotifications } from '@shared/hooks/useNotifications';
import { useAuth } from '@core/auth/useAuth';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { currencyApi } from '@modules/finance/foundation/currency/api/currencyApi';
import { exchangeRateTypeApi } from '@modules/finance/foundation/exchange-rate/api/exchangeRateTypeApi';
import { mainAccountApi } from '../../main-account/api/mainAccountApi';
import { fiscalCalendarApi } from '../../fiscal-calendar/api/fiscalCalendarApi';
import {
  accountStructureApi,
  type AccountStructureRecord,
} from '../../dimensions/api/accountStructureApi';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../routes/generalLedgerRoutePaths';
import {
  ledgerApi,
  type GainLossAccountType,
  type LedgerGainLossAccountRecord,
  type LedgerRecord,
} from '../api/ledgerApi';
import { errorMessage } from '@core/errors/errorMessage';

interface LedgerRow extends LedgerRecord {
  id: string;
  gainLossAccounts: LedgerGainLossAccountRecord[];
}

const GAIN_LOSS_LABELS: Record<GainLossAccountType, string> = {
  1: 'Realized gain',
  2: 'Realized loss',
  3: 'Unrealized gain',
  4: 'Unrealized loss',
};

const EMPTY_LEDGER: Omit<LedgerRow, 'id'> = {
  recId: 0,
  name: '',
  description: '',
  chartOfAccounts: 0,
  fiscalCalendar: 0,
  primaryForLegalEntity: 0,
  accountingCurrency: '',
  reportingCurrency: '',
  defaultExchangeRateType: 0,
  reportingCurrencyExchangeRateType: 0,
  gainLossAccounts: [],
};

/** A company-scoped lookup list the ledger form picks from. */
function useLookup<T>(name: string, load: (signal: AbortSignal) => Promise<T[]>): T[] {
  const company = useCompanyStore((state) => state.currentCompany);
  return (
    useQuery({
      queryKey: ['general-ledger', 'ledger-lookup', name, company],
      queryFn: ({ signal }) => load(signal),
    }).data ?? []
  );
}

async function loadLedger(signal: AbortSignal): Promise<LedgerRow[]> {
  const [ledger, gainLossAccounts] = await Promise.all([
    ledgerApi.current(signal),
    ledgerApi.gainLossAccounts(signal),
  ]);
  return ledger ? [{ ...ledger, id: String(ledger.recId), gainLossAccounts }] : [];
}

/**
 * D365 General ledger > Ledger setup > Ledger (Ledger, LedgerStructure, LedgerGainLossAccount).
 * The company's single ledger: its chart of accounts, fiscal calendar, currencies, the account
 * structures that validate its account combinations and the currency revaluation accounts.
 * Change chart of accounts is not offered once the ledger exists, as in the basic D365 flow.
 */
export function LedgerPage(): React.ReactElement {
  const { t } = useAppTranslation();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const { notifyError, notifySuccess } = useNotifications();
  const company = useCompanyStore((state) => state.currentCompany);
  const queryClient = useQueryClient();
  const canEdit = hasPermission(PERMISSIONS.LEDGER_EDIT);
  const [selectedStructure, setSelectedStructure] = useState<string | null>(null);
  const key = `ledger-${company}`;

  const charts = useLookup('charts', mainAccountApi.charts);
  const calendars = useLookup('calendars', fiscalCalendarApi.calendars);
  const currencies = useLookup('currencies', currencyApi.list);
  const rateTypes = useLookup('rate-types', exchangeRateTypeApi.list);
  const mainAccounts = useLookup('main-accounts', mainAccountApi.list);
  const structures = useLookup('account-structures', accountStructureApi.list);

  const refreshStructures = () =>
    queryClient.invalidateQueries({
      queryKey: ['general-ledger', 'ledger-lookup', 'account-structures', company],
    });

  const run = async (action: () => Promise<unknown>, success?: string) => {
    try {
      await action();
      if (success) notifySuccess(success);
    } catch (error) {
      notifyError(errorMessage(error));
    }
  };

  const options = useMemo(
    () => ({
      charts: charts.map((x) => ({ value: String(x.recId), label: x.name })),
      calendars: calendars.map((x) => ({ value: String(x.recId), label: x.calendarId })),
      currencies: currencies.map((x) => ({ value: x.currencyCode, label: x.currencyCode })),
      rateTypes: rateTypes.map((x) => ({ value: String(x.recId), label: x.type || x.name })),
    }),
    [calendars, charts, currencies, rateTypes]
  );

  const config = useMemo<EnterpriseListDetailsConfig<LedgerRow>>(() => {
    const assigned = structures.filter((x) => x.isAssignedToLedger);
    const assignable = structures.filter((x) => !x.isAssignedToLedger && !x.isDraft);
    const structureColumns: ColumnDef<AccountStructureRecord>[] = [
      { field: 'name', headerName: t('ledger.accountStructure', 'Account structure'), width: 180 },
      { field: 'description', headerName: t('ledger.name', 'Name'), width: 280 },
    ];
    const accountName = (id: string) =>
      mainAccounts.find((x) => x.mainAccountId === id)?.name ?? '';

    return {
      recordTableName: 'Ledger',
      getAuditRecordId: (x) => x.recId,
      dataSource: {
        type: 'remote',
        key,
        load: loadLedger,
        create: () =>
          Promise.reject(
            new Error(t('ledger.createdBySetup', 'The ledger is created with the legal entity.'))
          ),
        update: async (x) => {
          await ledgerApi.update(x);
          const gainLossAccounts = await ledgerApi.saveGainLossAccounts(
            x.gainLossAccounts.map(({ accountType, mainAccountId }) => ({
              accountType,
              mainAccountId,
            }))
          );
          return { ...x, gainLossAccounts };
        },
      },
      singleRecord: true,
      // Never called: a single-record page offers no New.
      createRecord: () => ({ ...EMPTY_LEDGER, id: 'new' }),
      getPrimaryText: (x) => x.name,
      getSecondaryText: (x) => x.description,
      getValues: (x) =>
        ({
          accountingCurrency: x.accountingCurrency,
          reportingCurrency: x.reportingCurrency,
          defaultExchangeRateType: x.defaultExchangeRateType
            ? String(x.defaultExchangeRateType)
            : '',
          reportingCurrencyExchangeRateType: x.reportingCurrencyExchangeRateType
            ? String(x.reportingCurrencyExchangeRateType)
            : '',
          budgetExchangeRateType: '',
        }) as DetailValues,
      setValues: (x, v) => ({
        ...x,
        accountingCurrency: String(v.accountingCurrency ?? ''),
        reportingCurrency: String(v.reportingCurrency ?? ''),
        defaultExchangeRateType: Number(v.defaultExchangeRateType) || 0,
        reportingCurrencyExchangeRateType: Number(v.reportingCurrencyExchangeRateType) || 0,
      }),
      headerFields: [
        {
          id: 'description',
          width: 190,
          label: t('ledger.description', 'Description'),
          getValue: (x) => x.description,
          setValue: (x, v) => ({ ...x, description: String(v ?? '') }),
        },
        {
          id: 'chartOfAccounts',
          width: 190,
          label: t('ledger.chartOfAccounts', 'Chart of accounts'),
          type: 'select',
          options: options.charts,
          masterRoute: GENERAL_LEDGER_ROUTE_PATHS.CHARTS_OF_ACCOUNTS,
          // D365 changes the chart only through Change chart of accounts.
          disabledWhen: (x) => x.chartOfAccounts > 0,
          getValue: (x) => (x.chartOfAccounts ? String(x.chartOfAccounts) : ''),
          setValue: (x, v) => ({ ...x, chartOfAccounts: Number(v) || 0 }),
        },
        {
          id: 'fiscalCalendar',
          width: 190,
          label: t('ledger.fiscalCalendar', 'Fiscal calendar'),
          type: 'select',
          options: options.calendars,
          masterRoute: GENERAL_LEDGER_ROUTE_PATHS.FISCAL_CALENDARS,
          getValue: (x) => (x.fiscalCalendar ? String(x.fiscalCalendar) : ''),
          setValue: (x, v) => ({ ...x, fiscalCalendar: Number(v) || 0 }),
        },
        {
          id: 'balancingDimension',
          width: 190,
          label: t('ledger.balancingDimension', 'Balancing financial dimension'),
          type: 'display',
          disabled: true,
          getValue: () => '',
          setValue: (x) => x,
        },
      ],
      sections: ({ record, editing, onRecordChange }) => [
        {
          id: 'account-structures',
          title: t('ledger.accountStructures', 'Account structures'),
          defaultExpanded: true,
          commands: [
            {
              id: 'add',
              label: t('common.add', 'Add'),
              disabled: !canEdit || !assignable.length,
              items: assignable.map((s) => ({
                id: s.name,
                label: `${s.name} – ${s.description}`,
                onClick: () =>
                  void run(async () => {
                    await accountStructureApi.assignToLedger(s.name);
                    await refreshStructures();
                  }),
              })),
            },
            {
              id: 'remove',
              label: t('common.remove', 'Remove'),
              disabled: !canEdit || !selectedStructure,
              onClick: () =>
                selectedStructure &&
                void run(async () => {
                  await accountStructureApi.removeFromLedger(selectedStructure);
                  setSelectedStructure(null);
                  await refreshStructures();
                }),
            },
            {
              id: 'configure',
              label: t('ledger.configureAccountStructures', 'Configure account structures'),
              onClick: () => navigate(GENERAL_LEDGER_ROUTE_PATHS.ACCOUNT_STRUCTURES),
            },
          ],
          content: (
            <DataGrid
              rows={assigned}
              columns={structureColumns}
              height={180}
              hideToolbar
              hideSidebar
              hideFooter
              selectionMode="single"
              selectedIds={
                selectedStructure
                  ? assigned.filter((x) => x.name === selectedStructure).map((x) => x.id)
                  : []
              }
              onRowClick={(row) => setSelectedStructure(row.name)}
              storageKey="general-ledger.ledger-structures"
            />
          ),
        },
        {
          id: 'currency',
          title: t('ledger.currency', 'Currency'),
          defaultExpanded: true,
          gridTemplateColumns: 'repeat(5, 205px)',
          groups: [
            {
              id: 'accountingCurrency',
              fields: [
                {
                  name: 'accountingCurrency',
                  label: t('ledger.accountingCurrency', 'Accounting currency'),
                  type: 'select',
                  masterRoute: FOUNDATION_ROUTE_PATHS.CURRENCIES,
                  options: options.currencies,
                },
              ],
            },
            {
              id: 'reportingCurrency',
              fields: [
                {
                  name: 'reportingCurrency',
                  label: t('ledger.reportingCurrency', 'Reporting currency'),
                  type: 'select',
                  masterRoute: FOUNDATION_ROUTE_PATHS.CURRENCIES,
                  options: options.currencies,
                },
              ],
            },
            {
              id: 'defaultExchangeRateType',
              fields: [
                {
                  name: 'defaultExchangeRateType',
                  label: t('ledger.accountingRateType', 'Accounting currency exchange rate type'),
                  type: 'select',
                  masterRoute: FOUNDATION_ROUTE_PATHS.EXCHANGE_RATE_TYPES,
                  options: options.rateTypes,
                },
              ],
            },
            {
              id: 'reportingCurrencyExchangeRateType',
              fields: [
                {
                  name: 'reportingCurrencyExchangeRateType',
                  label: t('ledger.reportingRateType', 'Reporting currency exchange rate type'),
                  type: 'select',
                  masterRoute: FOUNDATION_ROUTE_PATHS.EXCHANGE_RATE_TYPES,
                  options: options.rateTypes,
                  disabled: !record.reportingCurrency,
                },
              ],
            },
            {
              id: 'budgetExchangeRateType',
              fields: [
                {
                  name: 'budgetExchangeRateType',
                  label: t('ledger.budgetRateType', 'Budget exchange rate type'),
                  type: 'display',
                  disabled: true,
                },
              ],
            },
          ],
        },
        {
          id: 'revaluation',
          title: t('ledger.revaluationAccounts', 'Accounts for currency revaluation'),
          defaultExpanded: true,
          content: (
            <DataGrid
              rows={record.gainLossAccounts.map((x) => ({ ...x, id: String(x.accountType) }))}
              columns={[
                {
                  field: 'accountType',
                  headerName: t('ledger.posting', 'Posting'),
                  width: 180,
                  valueGetter: ({ row }) =>
                    t(`ledger.gainLoss.${row.accountType}`, GAIN_LOSS_LABELS[row.accountType]),
                },
                {
                  field: 'mainAccountId',
                  headerName: t('ledger.mainAccount', 'Main account'),
                  width: 220,
                  renderCell: ({ row }) =>
                    editing ? (
                      <Autocomplete
                        size="small"
                        fullWidth
                        options={mainAccounts.map((a) => a.mainAccountId)}
                        value={row.mainAccountId || null}
                        getOptionLabel={(id) => `${id} ${accountName(id)}`.trim()}
                        onChange={(_, id) =>
                          onRecordChange({
                            ...record,
                            gainLossAccounts: record.gainLossAccounts.map((g) =>
                              g.accountType === row.accountType
                                ? { ...g, mainAccountId: id ?? '', name: accountName(id ?? '') }
                                : g
                            ),
                          })
                        }
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            variant="standard"
                            aria-label={GAIN_LOSS_LABELS[row.accountType]}
                          />
                        )}
                      />
                    ) : (
                      row.mainAccountId
                    ),
                },
                {
                  field: 'name',
                  headerName: t('ledger.name', 'Name'),
                  width: 320,
                  valueGetter: ({ row }) => row.name || accountName(row.mainAccountId),
                },
              ]}
              height={220}
              hideToolbar
              hideSidebar
              hideFooter
              storageKey="general-ledger.ledger-revaluation"
            />
          ),
        },
      ],
      commands: [
        {
          id: 'ledger-calendar',
          label: t('ledger.commands.ledgerCalendar', 'Ledger calendar'),
          onClick: () => navigate(GENERAL_LEDGER_ROUTE_PATHS.LEDGER_CALENDARS),
        },
        {
          id: 'recalculate',
          label: t('ledger.commands.recalculate', 'Recalculate ledger periods'),
          disabled: !canEdit,
          onClick: () =>
            void run(async () => {
              const result = await ledgerApi.recalculatePeriods();
              notifySuccess(
                t('ledger.recalculated', {
                  defaultValue: '{{periods}} ledger periods were added.',
                  periods: result.createdPeriods,
                })
              );
            }),
        },
        {
          id: 'change-chart',
          label: t('ledger.commands.changeChart', 'Change chart of accounts'),
          disabled: true,
        },
      ],
      permissions: { view: PERMISSIONS.LEDGER_VIEW, edit: PERMISSIONS.LEDGER_EDIT },
      validate: (x) => {
        const errors: Record<string, string> = {};
        if (!x.chartOfAccounts)
          errors.chartOfAccounts = t('ledger.validation.chart', 'Chart of accounts is required.');
        if (!x.fiscalCalendar)
          errors.fiscalCalendar = t('ledger.validation.calendar', 'Fiscal calendar is required.');
        if (!x.accountingCurrency)
          errors.accountingCurrency = t(
            'ledger.validation.currency',
            'Accounting currency is required.'
          );
        return errors;
      },
      presentation: { mode: 'list', listInitiallyVisible: false },
    };
    // run/refreshStructures only use stable handles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canEdit, key, mainAccounts, navigate, options, selectedStructure, structures, t]);

  return (
    <ListDetailsPage variant="enterprise" title={t('ledger.title', 'Ledger')} config={config} />
  );
}
