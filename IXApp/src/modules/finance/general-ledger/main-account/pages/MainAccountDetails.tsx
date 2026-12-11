import { FOUNDATION_ROUTE_PATHS } from '@modules/finance/foundation/routes/foundationRoutePaths';
import React from 'react';
import FunctionsIcon from '@mui/icons-material/Functions';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { ListDetailsTreePage } from '@patterns/list-details-tree';
import type { ListDetailsTreePageConfig } from '@patterns/list-details-tree';
import type { DetailValue, DetailValues } from '@patterns/list-details/types';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../routes/generalLedgerRoutePaths';
import { mainAccountApi, type MainAccountRecord } from '../api/mainAccountApi';
import { mainAccountCategoryApi } from '../../main-account-category/api/mainAccountCategoryApi';
import { matchesMainAccountMask } from '../../chart-of-accounts/api/ledgerChartOfAccountsApi';

const text = (value: DetailValue | undefined) => String(value ?? '');
const int = (value: DetailValue | undefined) => Number(value) || 0;
const optionalNumber = (value: DetailValue | undefined) =>
  Number(value ?? 0) === 0 ? '' : String(value);
/** The server models a flag as the NoYes enum, where 1 is yes. */
const noYes = (value: DetailValue | undefined) => (value ? 1 : 0);
/** The form edits a date as yyyy-MM-dd; an empty value clears the limit. */
const day = (value: string | null | undefined) => value?.slice(0, 10) ?? '';
const dayOrNull = (value: DetailValue | undefined) => {
  const date = text(value).trim();
  return date ? date : null;
};

/**
 * D365 Main accounts - chart of accounts. Opened from the Chart of accounts form with
 * `?chart=` the list shows that chart only; `account` selects a main account and `mode=new`
 * starts a new one in the chart.
 */
export function MainAccountDetails(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  const [params] = useSearchParams();
  const chartParam = Number(params.get('chart')) || 0;
  const accountParam = params.get('account') ?? undefined;
  const newParam = params.get('mode') === 'new';
  return (
    <MainAccountDetailsContent
      key={`${company}:${chartParam}:${accountParam ?? ''}:${newParam}`}
      company={company}
      chartFilter={chartParam}
      initialAccount={accountParam}
      startNew={newParam}
    />
  );
}

interface MainAccountDetailsContentProps {
  company: string;
  /** RecId of the chart of accounts to show; 0 shows every main account. */
  chartFilter: number;
  initialAccount?: string;
  startNew: boolean;
}

function MainAccountDetailsContent({
  company,
  chartFilter,
  initialAccount,
  startNew,
}: MainAccountDetailsContentProps): React.ReactElement {
  const { t } = useAppTranslation();
  const label = (key: string) => t(`mainAccount.${key}`);
  const navigate = useNavigate();
  const [selected, setSelected] = React.useState<MainAccountRecord | null>(null);
  // The form is titled by the chart of accounts the selected account belongs to.
  const charts = useQuery({
    queryKey: ['ledger-chart-of-accounts', company],
    queryFn: ({ signal }) => mainAccountApi.charts(signal),
  });
  const currencies = useQuery({
    queryKey: ['main-account-currencies', company],
    queryFn: ({ signal }) => mainAccountApi.currencies(signal),
  });
  const chart =
    (charts.data ?? []).find(
      (row) => row.recId === (chartFilter || selected?.ledgerChartOfAccounts)
    ) ?? (chartFilter ? undefined : (charts.data ?? [])[0]);
  const title = chart ? `${label('title')}: ${chart.name}` : label('title');
  // D365 looks the category up in MainAccountCategory; a closed category cannot be newly chosen.
  const categories = useQuery({
    queryKey: ['main-account-categories', company],
    queryFn: ({ signal }) => mainAccountCategoryApi.list(signal),
  });
  const categoryOptions = [
    { value: '0', label: t('mainAccountCategory.lookup.none', 'None') },
    ...(categories.data ?? [])
      .filter((row) => !row.closed || row.accountCategoryRef === selected?.accountCategoryRef)
      .map((row) => ({
        value: String(row.accountCategoryRef),
        label: `${row.accountCategory} - ${row.description}`,
      })),
  ];

  const options = (prefix: string, count: number, from = 0) =>
    Array.from({ length: count }, (_, index) => ({
      value: String(index + from),
      label: label(`${prefix}.${index + from}`),
    }));
  /** FieldControl: Optional, Fill in, Table, List. */
  const fieldControlOptions = options('fieldControl', 4);
  const debitCreditOptions = options('debitCredit', 3);
  const supportedControlOptions = fieldControlOptions.filter((option) => option.value !== '3');
  const currencyOptions = (currencies.data ?? []).map((item) => ({
    value: item.currencyCode,
    label: `${item.currencyCode} - ${item.txt}`,
  }));

  const config: ListDetailsTreePageConfig<MainAccountRecord> = {
    recordTableName: 'MainAccount',
    initialSelectedId: initialAccount,
    initialMode: startNew ? 'new' : undefined,
    filterStorageKey: 'main-accounts',
    dataSource: {
      type: 'remote',
      key: `main-accounts-${company}-${chartFilter}`,
      load: async (signal) => {
        const rows = await mainAccountApi.list(signal);
        return chartFilter ? rows.filter((row) => row.ledgerChartOfAccounts === chartFilter) : rows;
      },
      create: (record) => mainAccountApi.create(record),
      update: async (record) => mainAccountApi.update(record.id, record),
      delete: (record) => mainAccountApi.remove(record.id),
    },
    createRecord: (): MainAccountRecord => ({
      id: `new-${crypto.randomUUID()}`,
      recId: 0,
      mainAccountId: '',
      name: '',
      type: 1,
      currencyCode: '',
      accountCategoryRef: 0,
      ledgerChartOfAccounts: chartFilter || (chart?.recId ?? 0),
      offsetLedgerDimension: 0,
      openingAccount: 0,
      postingType: 0,
      debitCreditProposal: 0,
      debitCreditCheck: 0,
      debitCreditBalanceDemand: 0,
      mandatoryPaymentReference: 0,
      validateCurrency: 0,
      validatePosting: 0,
      validateUser: 0,
      userId: '',
      activeFrom: null,
      activeTo: null,
      suspended: 0,
      closeType: 0,
      closing: 0,
      monetary: 0,
      exchangeAdjustmentRateType: 0,
      reportingExchangeAdjustmentRateType: 0,
      reportingAccountType: 0,
      consolidationMainAccount: '',
      groupLevel01: '',
      groupLevel02: '',
      groupLevel03: '',
      doNotAllowManualEntry: false,
    }),
    // The list reads "account, name", as the chart of accounts does.
    getPrimaryText: (record) => `${record.mainAccountId}, ${record.name}`,
    getSecondaryText: () => '',
    matchesSearch: (record, query) =>
      `${record.mainAccountId} ${record.name}`
        .toLocaleLowerCase()
        .includes(query.toLocaleLowerCase()),
    getValues: (record): DetailValues => ({
      mainAccountId: record.mainAccountId,
      doNotAllowManualEntry: record.doNotAllowManualEntry,
      name: record.name,
      ledgerChartOfAccounts: record.ledgerChartOfAccounts,
      type: record.type,
      accountCategoryRef: record.accountCategoryRef,
      debitCreditProposal: record.debitCreditProposal,
      debitCreditCheck: record.debitCreditCheck,
      debitCreditBalanceDemand: record.debitCreditBalanceDemand,
      offsetLedgerDimension: record.offsetLedgerDimension,
      openingAccount: record.openingAccount,
      closing: Boolean(record.closing),
      monetary: Boolean(record.monetary),
      closeType: record.closeType,
      consolidationMainAccount: record.consolidationMainAccount,
      currencyCode: record.currencyCode,
      validateCurrency: record.validateCurrency,
      exchangeAdjustmentRateType: record.exchangeAdjustmentRateType,
      reportingExchangeAdjustmentRateType: record.reportingExchangeAdjustmentRateType,
      reportingAccountType: record.reportingAccountType,
      groupLevel01: record.groupLevel01,
      groupLevel02: record.groupLevel02,
      groupLevel03: record.groupLevel03,
      validateUser: record.validateUser,
      userId: record.userId,
      activeFrom: day(record.activeFrom),
      activeTo: day(record.activeTo),
      suspended: Boolean(record.suspended),
      postingType: record.postingType,
      validatePosting: record.validatePosting,
    }),
    // The reference form carries no header fields: Main account and Name live in General.
    headerFields: [],
    setValues: (record, values): MainAccountRecord => ({
      ...record,
      mainAccountId: text(values.mainAccountId).trim(),
      doNotAllowManualEntry: Boolean(values.doNotAllowManualEntry),
      name: text(values.name).trim(),
      ledgerChartOfAccounts: int(values.ledgerChartOfAccounts),
      type: int(values.type),
      accountCategoryRef: int(values.accountCategoryRef),
      debitCreditProposal: int(values.debitCreditProposal),
      debitCreditCheck: int(values.debitCreditCheck),
      debitCreditBalanceDemand: int(values.debitCreditBalanceDemand),
      offsetLedgerDimension: int(values.offsetLedgerDimension),
      openingAccount: int(values.openingAccount),
      closing: noYes(values.closing),
      monetary: noYes(values.monetary),
      closeType: int(values.closeType),
      consolidationMainAccount: text(values.consolidationMainAccount).trim(),
      currencyCode: text(values.currencyCode).trim(),
      validateCurrency: int(values.validateCurrency),
      exchangeAdjustmentRateType: int(values.exchangeAdjustmentRateType),
      reportingExchangeAdjustmentRateType: int(values.reportingExchangeAdjustmentRateType),
      reportingAccountType: int(values.reportingAccountType),
      groupLevel01: text(values.groupLevel01).trim(),
      groupLevel02: text(values.groupLevel02).trim(),
      groupLevel03: text(values.groupLevel03).trim(),
      validateUser: int(values.validateUser),
      userId: text(values.userId).trim(),
      activeFrom: dayOrNull(values.activeFrom),
      activeTo: dayOrNull(values.activeTo),
      suspended: noYes(values.suspended),
      postingType: int(values.postingType),
      validatePosting: int(values.validatePosting),
    }),
    validate: (record) => {
      const errors: Record<string, string> = {};
      if (!record.mainAccountId.trim()) errors.mainAccountId = label('validation.accountRequired');
      // D365 checks a new main account against its chart's main account mask.
      const mask =
        (charts.data ?? []).find((row) => row.recId === record.ledgerChartOfAccounts)
          ?.mainAccountFormatMask ?? '';
      if (
        record.recId === 0 &&
        record.mainAccountId.trim() &&
        !matchesMainAccountMask(record.mainAccountId.trim(), mask)
      )
        errors.mainAccountId = t('mainAccount.validation.maskMismatch', {
          defaultValue: 'The main account does not match the main account mask {{mask}}.',
          mask,
        });
      if (!record.name.trim()) errors.name = label('validation.nameRequired');
      if (record.ledgerChartOfAccounts <= 0)
        errors.ledgerChartOfAccounts = label('validation.chartRequired');
      if (record.activeFrom && record.activeTo && record.activeFrom > record.activeTo)
        errors.activeTo = label('validation.activeDateOrder');
      if (record.validateCurrency === 2 && !record.currencyCode.trim())
        errors.currencyCode = label('validation.currencyRequired');
      return errors;
    },
    sections: ({ record }) => [
      {
        id: 'general',
        title: label('sections.general'),
        defaultExpanded: true,
        gridTemplateColumns: 'repeat(6, minmax(135px, 1fr))',
        columnGap: 2,
        commands: [
          {
            id: 'totals',
            label: label('commands.totals'),
            icon: <FunctionsIcon fontSize="small" />,
            disabled: true,
          },
          {
            id: 'assign-template',
            label: label('commands.assignTemplate'),
            items: [
              { id: 'assign', label: label('commands.assignTemplateItem'), disabled: true },
              { id: 'remove', label: label('commands.removeTemplate'), disabled: true },
            ],
          },
          {
            id: 'additional-consolidation-accounts',
            label: label('commands.additionalConsolidationAccounts'),
            disabled: true,
          },
          {
            id: 'currency-code-validation',
            label: label('commands.currencyCodeValidation'),
            disabled: true,
          },
        ],
        groups: [
          {
            id: 'identification',
            title: label('groups.identification'),
            fields: [
              {
                name: 'mainAccountId',
                label: label('fields.mainAccount'),
                disabled: record.recId > 0,
              },
              { name: 'name', label: label('fields.name') },
              {
                name: 'ledgerChartOfAccounts',
                label: label('fields.chartOfAccounts'),
                type: 'select',
                masterRoute: GENERAL_LEDGER_ROUTE_PATHS.CHARTS_OF_ACCOUNTS,
                disabled: record.recId > 0,
                options: (charts.data ?? []).map((item) => ({
                  value: String(item.recId),
                  label: item.name,
                })),
              },
              {
                name: 'type',
                label: label('fields.mainAccountType'),
                type: 'select',
                options: options('types', 5, 1),
                sectionTitle: label('groups.ledger'),
              },
              {
                name: 'reportingAccountType',
                label: label('fields.reportingType'),
                type: 'number',
                formatValue: optionalNumber,
                disabled: true,
              },
              {
                name: 'accountCategoryRef',
                label: label('fields.mainAccountCategory'),
                type: 'select',
                masterRoute: GENERAL_LEDGER_ROUTE_PATHS.MAIN_ACCOUNT_CATEGORIES,
                options: categoryOptions,
                disabled: categoryOptions.length === 0,
                formatValue: (value) =>
                  categoryOptions.find((option) => option.value === String(value))?.label ??
                  optionalNumber(value),
              },
            ],
          },
          {
            id: 'debit-credit',
            fields: [
              {
                name: 'debitCreditProposal',
                label: label('fields.debitCreditDefault'),
                type: 'select',
                options: debitCreditOptions,
                formatValue: (value) =>
                  Number(value ?? 0) === 0 ? '' : label(`debitCredit.${value}`),
              },
              {
                name: 'debitCreditCheck',
                label: label('fields.debitCreditRequirement'),
                type: 'select',
                options: debitCreditOptions,
                formatValue: (value) =>
                  Number(value ?? 0) === 0 ? '' : label(`debitCredit.${value}`),
              },
              {
                name: 'debitCreditBalanceDemand',
                label: label('fields.balanceControl'),
                type: 'select',
                options: options('balanceDemand', 2),
                disabled: true,
              },
              {
                name: 'offsetLedgerDimension',
                label: label('fields.offsetAccount'),
                type: 'number',
                formatValue: optionalNumber,
                disabled: true,
                sectionTitle: label('groups.relatedAccounts'),
              },
              {
                name: 'openingAccount',
                label: label('fields.openingAccount'),
                type: 'number',
                formatValue: optionalNumber,
                disabled: true,
              },
            ],
          },
          {
            id: 'administration',
            title: label('groups.administration'),
            fields: [
              {
                name: 'doNotAllowManualEntry',
                label: label('fields.doNotAllowManualEntry'),
                type: 'boolean',
                booleanVariant: 'checkbox',
              },
              { name: 'activeFrom', label: label('fields.activeFrom'), type: 'date' },
              { name: 'activeTo', label: label('fields.activeTo'), type: 'date' },
              {
                name: 'suspended',
                label: label('fields.suspended'),
                type: 'boolean',
                booleanVariant: 'checkbox',
              },
              {
                name: 'closing',
                label: label('fields.closing'),
                type: 'boolean',
                booleanVariant: 'checkbox',
                disabled: true,
              },
            ],
          },
          {
            id: 'closing-and-consolidation',
            fields: [
              {
                name: 'closeType',
                label: label('fields.closeType'),
                type: 'select',
                options: options('closeType', 2),
                disabled: true,
              },
              {
                name: 'affiliateBusinessUnit',
                label: label('fields.affiliateBusinessUnit'),
                type: 'display',
                disabled: true,
              },
              {
                name: 'consolidationMainAccount',
                label: label('fields.defaultConsolidationAccount'),
                sectionTitle: label('groups.consolidation'),
                disabled: true,
              },
              {
                name: 'currencyCode',
                label: label('fields.defaultCurrency'),
                type: 'select',
                masterRoute: FOUNDATION_ROUTE_PATHS.CURRENCIES,
                options: currencyOptions,
                sectionTitle: label('groups.currency'),
              },
            ],
          },
          {
            id: 'currency-and-reporting',
            fields: [
              {
                name: 'validateCurrency',
                label: label('fields.validateCurrencyCode'),
                type: 'select',
                options: supportedControlOptions,
              },
              {
                name: 'monetary',
                label: label('fields.foreignCurrencyRevaluation'),
                type: 'boolean',
                disabled: true,
              },
              {
                name: 'exchangeAdjustmentRateType',
                label: label('fields.exchangeRateType'),
                type: 'number',
                formatValue: optionalNumber,
                disabled: true,
              },
              {
                name: 'reportingExchangeAdjustmentRateType',
                label: label('fields.reportingCurrencyExchangeRateType'),
                type: 'number',
                formatValue: optionalNumber,
                disabled: true,
              },
              {
                name: 'reportingGroup',
                label: label('fields.reportingGroup'),
                type: 'display',
                disabled: true,
                sectionTitle: label('groups.reporting'),
              },
            ],
          },
          {
            id: 'reporting-categories',
            fields: [
              {
                name: 'reportingCategoryCorp',
                label: label('fields.reportingCategoryCorp'),
                type: 'display',
                disabled: true,
              },
              {
                name: 'reportingSubGroup',
                label: label('fields.reportingSubGroup'),
                type: 'display',
                disabled: true,
              },
              {
                name: 'isBsReportingGroup',
                label: label('fields.isBsReportingGroup'),
                type: 'display',
                disabled: true,
              },
            ],
          },
        ],
      },
      {
        id: 'legal-entity-overrides',
        title: label('sections.legalEntityOverrides'),
        defaultExpanded: false,
        content: <>{label('hints.legalEntityOverrides')}</>,
      },
      {
        id: 'posting-validation',
        title: label('sections.postingValidation'),
        defaultExpanded: true,
        columns: 2,
        commands: [
          { id: 'user-validation', label: label('commands.userValidation'), disabled: true },
          { id: 'posting-validation', label: label('commands.postingValidation'), disabled: true },
        ],
        groups: [
          {
            id: 'user',
            title: label('groups.user'),
            fields: [
              { name: 'userId', label: label('fields.userId'), disabled: true },
              {
                name: 'validateUser',
                label: label('fields.validateUser'),
                type: 'select',
                options: fieldControlOptions,
                disabled: true,
              },
            ],
          },
          {
            id: 'posting-type',
            title: label('groups.postingType'),
            fields: [
              {
                name: 'postingType',
                label: label('fields.postingType'),
                type: 'select',
                options: [
                  { value: '0', label: label('postingTypes.0') },
                  { value: '14', label: label('postingTypes.14') },
                ],
                formatValue: (value) =>
                  Number(value ?? 0) === 0
                    ? ''
                    : Number(value) === 14
                      ? label('postingTypes.14')
                      : String(value),
              },
              {
                name: 'validatePosting',
                label: label('fields.postingTypeValidation'),
                type: 'select',
                options: supportedControlOptions,
              },
            ],
          },
        ],
      },
      {
        id: 'financial-reporting',
        title: label('sections.financialReporting'),
        defaultExpanded: false,
        groups: [
          {
            id: 'reporting-levels',
            fields: [
              { name: 'groupLevel01', label: label('fields.level1'), disabled: true },
              { name: 'groupLevel02', label: label('fields.level2'), disabled: true },
              { name: 'groupLevel03', label: label('fields.level3'), disabled: true },
            ],
          },
        ],
      },
      {
        id: 'advanced-rules',
        title: label('sections.advancedRules'),
        defaultExpanded: false,
        content: <>{label('hints.advancedRules')}</>,
      },
    ],
    onSelectionChange: setSelected,
    commands: [
      {
        id: 'new-from-template',
        menuLabel: label('commands.newFromTemplate'),
        label: label('commands.newFromTemplateItem'),
        disabled: true,
      },
      {
        id: 'remove-template',
        menuLabel: label('commands.newFromTemplate'),
        label: label('commands.removeTemplate'),
        disabled: true,
      },
      {
        id: 'transactions',
        label: label('commands.transactions'),
        requiresSelection: true,
        onClick: (record) =>
          record && navigate(GENERAL_LEDGER_ROUTE_PATHS.ledgerTransAccount(record.mainAccountId)),
      },
      {
        id: 'accounting-source-explorer',
        label: label('commands.accountingSourceExplorer'),
        requiresSelection: true,
        onClick: (record) =>
          record &&
          navigate(
            GENERAL_LEDGER_ROUTE_PATHS.accountingSourceExplorer({
              mainAccount: record.mainAccountId,
            })
          ),
      },
      { id: 'name-translations', label: label('commands.nameTranslations'), disabled: true },
      { id: 'account-statement', label: label('commands.accountStatement'), disabled: true },
      { id: 'total-accounts', label: label('commands.totalAccounts'), disabled: true },
    ],
    // Main accounts are a flat chart, so every node is a root.
    tree: {
      getParentId: () => null,
      getLabel: (record) => `${record.mainAccountId}, ${record.name}`,
      compare: (left, right) => left.mainAccountId.localeCompare(right.mainAccountId),
      ariaLabel: label('title'),
      rowHeight: 26,
    },
    listPager: {},
    presentation: {
      mode: 'list',
      listInitiallyVisible: true,
      listVisibilityStorageKey: 'ixapp.main-account-details.reference-v2',
      listWidth: 250,
      listMinWidth: 220,
      listMaxWidth: 400,
      listWidthStorageKey: 'main-accounts-tree-reference-v2',
    },
    advancedFilter: {
      fieldLabel: label('fields.name'),
      getValue: (record) => record.name,
      matches: (record, value) =>
        `${record.mainAccountId} ${record.name}`
          .toLocaleLowerCase()
          .includes(value.trim().toLocaleLowerCase()),
    },
  };

  return <ListDetailsTreePage title={title} config={config} />;
}
