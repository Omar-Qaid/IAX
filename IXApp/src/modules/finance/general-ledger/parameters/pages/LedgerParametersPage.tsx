import React from 'react';
import { Alert, Box, CircularProgress } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SetupPage } from '@patterns/setup/SetupPage';
import type { SetupSectionConfig } from '@patterns/setup/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAuth } from '@core/auth/useAuth';
import { PERMISSIONS } from '@core/permissions/permissions';
import { ledgerParametersApi, type LedgerParameters } from '../ledgerParametersApi';

/**
 * Fields no operation applies (or that belong to year-end close / advanced features): shown
 * read-only so they are never saved as if they worked. See the GL GAP-IMPLEMENTATION-SETTINGS.md.
 */
const readOnlyFields = new Set<string>([
  'checkJournalizing',
  'allowMultipleTransactionsWithinOneVoucher',
  'reverseOppositeSignAmounts',
  'limitedOpenFiscalPeriods',
  'maxRoundingDifferenceMst',
  'enableLedgerSettlementPartialSettlement',
  'periodClosingPosting',
  'deleteOpening',
  'openingVoucher',
  'yearClosed',
]);
const numberFields = ['maxRoundingDifferenceMst'] as const;
/** Saved as a select: D365 "Check for voucher used" (0 Not checked, 1 Reject duplicate). */
const selectFields = ['checkVoucher'] as const;

/**
 * Controls of the reference form that IXApi does not store (reporting-currency rounding, journal
 * sorting, journalizing report, upload journal, project, cash control, prior-year correction).
 * They show D365's default, read-only, and are never sent on save.
 */
const unstoredDefaults: Record<string, string | number | boolean> = {
  abortErrorAccountDisplay: false,
  maxPennyRoundingReporting: 0.01,
  journalSortingDirection: 'ascending',
  priorYearCorrection: false,
  extendedLedgerJournal: false,
  startJournalizingAtPageOne: false,
  uploadJournalName: '',
  projectAllowDimensionEdit: true,
  enableCashControl: false,
};

/** D365 General ledger > Ledger setup > General ledger parameters. */
export function LedgerParametersPage(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  return <CompanyLedgerParameters key={company} company={company} />;
}

function CompanyLedgerParameters({ company }: { company: string }): React.ReactElement {
  const { t } = useAppTranslation();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.LEDGER_PARAMETERS_EDIT);
  const cache = useQueryClient();
  const key = ['general-ledger', 'parameters', company] as const;
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => ledgerParametersApi.get(signal) });
  const field = (
    name: keyof LedgerParameters,
    fallback: string,
    type: 'boolean' | 'number' = 'boolean'
  ): SetupSectionConfig['fields'][number] => ({
    name,
    label: t(`ledgerParameters.fields.${name}`, fallback),
    type,
    disabled: readOnlyFields.has(name),
  });
  const unstored = (
    name: string,
    fallback: string,
    type: 'boolean' | 'number' | 'select' | 'text',
    placement: { column: string; group?: string },
    options?: Array<{ value: string; label: string }>
  ) => ({
    name,
    label: t(`ledgerParameters.fields.${name}`, fallback),
    type,
    options,
    disabled: true,
    ...placement,
  });
  const sections: SetupSectionConfig[] = [
    {
      id: 'general',
      tab: 'ledger',
      title: t('ledgerParameters.sections.general', 'General'),
      fields: [
        {
          ...field('checkVoucher', 'Check for voucher used'),
          type: 'select',
          column: 'general',
          group: t('ledgerParameters.groups.general', 'General'),
          options: [
            { value: '0', label: t('ledgerParameters.checkVoucher.notChecked', 'Not checked') },
            { value: '1', label: t('ledgerParameters.checkVoucher.rejectDuplicate', 'Reject duplicate') },
          ],
        },
        { ...field('checkContinuous', 'Check for continuous numbers'), column: 'general' },
        unstored('abortErrorAccountDisplay', 'Interrupt in case of error account', 'boolean', { column: 'penny' }),
        { ...field('maxRoundingDifferenceMst', 'Maximum penny difference', 'number'), column: 'penny' },
        unstored('maxPennyRoundingReporting', 'Maximum penny-rounding in the reporting currency', 'number', {
          column: 'voucher',
        }),
        {
          ...field('allowMultipleTransactionsWithinOneVoucher', 'Allow multiple transactions within one voucher'),
          column: 'voucher',
        },
        unstored('journalSortingDirection', 'Journal sorting direction', 'select', { column: 'voucher' }, [
          { value: 'ascending', label: t('ledgerParameters.sorting.ascending', 'Ascending') },
          { value: 'descending', label: t('ledgerParameters.sorting.descending', 'Descending') },
        ]),
        unstored('priorYearCorrection', 'Prior-year correction', 'boolean', {
          column: 'correction',
          group: t('ledgerParameters.groups.correction', 'Correction'),
        }),
        unstored('extendedLedgerJournal', 'Extended ledger journal', 'boolean', {
          column: 'journalizing',
          group: t('ledgerParameters.groups.journalizing', 'Journalizing'),
        }),
        unstored('startJournalizingAtPageOne', 'Start journalizing report at page one', 'boolean', {
          column: 'journalizing',
        }),
        { ...field('checkJournalizing', 'Check journalizing'), column: 'journalizing' },
        unstored('uploadJournalName', 'Upload journal name', 'text', {
          column: 'upload',
          group: t('ledgerParameters.groups.uploadJournal', 'Upload journal'),
        }),
        unstored('projectAllowDimensionEdit', 'Allow the financial dimensions to be edited', 'boolean', {
          column: 'upload',
          group: t('ledgerParameters.groups.project', 'Project'),
        }),
        unstored('enableCashControl', 'Enable cash control', 'boolean', {
          column: 'cash',
          group: t('ledgerParameters.groups.cashControl', 'Cash control validation'),
        }),
      ],
    },
    {
      id: 'accounting-rules',
      tab: 'ledger',
      defaultExpanded: false,
      title: t('ledgerParameters.sections.accountingRules', 'Accounting rules'),
      fields: [
        field('transactionReversalCorrection', 'Transaction reversal as correction'),
        field('reverseOppositeSignAmounts', 'Reverse entries with opposite sign'),
        field('limitedOpenFiscalPeriods', 'Limited open fiscal periods'),
      ],
    },
    {
      id: 'year-end',
      tab: 'ledger',
      defaultExpanded: false,
      title: t('ledgerParameters.sections.yearEnd', 'Fiscal year close'),
      fields: [
        field('periodClosingPosting', 'Post closing transactions'),
        field('deleteOpening', 'Delete existing year-end entries when re-closing'),
        field('openingVoucher', 'Opening voucher per fiscal year'),
        field('yearClosed', 'Year closed'),
      ],
    },
    {
      id: 'electronic-reporting',
      tab: 'ledger',
      defaultExpanded: false,
      title: t('ledgerParameters.sections.electronicReporting', 'Electronic reporting'),
      note: t(
        'ledgerParameters.notes.electronicReporting',
        'Electronic reporting formats are outside the basic ledger scope.'
      ),
      fields: [],
    },
    {
      id: 'settlement',
      tab: 'ledger-settlements',
      title: t('ledgerParameters.sections.settlement', 'Ledger settlement'),
      fields: [
        field('enableLedgerSettlement', 'Enable ledger settlement'),
        field('enableLedgerSettlementPartialSettlement', 'Allow partial settlement'),
      ],
    },
  ];
  /** The form's navigation tabs, in D365's order; tabs without settings show the empty message. */
  const navigationItems = [
    ['ledger', 'Ledger', 'Set up general information for general ledger'],
    ['sales-tax', 'Sales tax'],
    ['withholding-tax', 'Withholding tax'],
    ['inventory-dimensions', 'Inventory dimensions'],
    ['reverse-charge', 'Reverse charge'],
    ['number-sequences', 'Number sequences'],
    ['batch-transfer-rules', 'Batch transfer rules'],
    ['income-tax', 'Income tax'],
    ['chart-of-accounts', 'Chart of accounts and dimensions'],
    ['saf-t', 'Standard Audit File for Tax (SAF-T)'],
    ['ledger-settlements', 'Ledger settlements', 'Set up ledger settlements'],
    ['financial-tags', 'Financial tags'],
  ].map(([id, label, description]) => ({
    id,
    label: t(`ledgerParameters.tabs.${id}`, label),
    description: description ? t(`ledgerParameters.tabDescriptions.${id}`, description) : undefined,
  }));
  if (query.isLoading)
    return (
      <Box sx={{ p: 2 }}>
        <CircularProgress aria-label={t('common.loading', 'Loading')} />
      </Box>
    );
  if (query.error || !query.data)
    return (
      <Box sx={{ p: 2 }}>
        <Alert severity="error">
          {query.error instanceof Error ? query.error.message : t('errors.generic')}
        </Alert>
      </Box>
    );
  const data = query.data;
  const flags = sections
    .flatMap((s) => s.fields.map((f) => f.name))
    .filter(
      (n) =>
        !numberFields.includes(n as never) &&
        !selectFields.includes(n as never) &&
        !(n in unstoredDefaults)
    );
  return (
    <SetupPage
      title={t('ledgerParameters.title', 'General ledger parameters')}
      viewLabel={t('pages.customerParameters.standardView')}
      optionsLabel={t('customerCommands.options')}
      navigationItems={navigationItems}
      emptyTabMessage={t(
        'ledgerParameters.emptyTab',
        'These settings are outside the basic general ledger scope.'
      )}
      sections={sections}
      initialValues={{
        ...Object.fromEntries(flags.map((f) => [f, data[f as keyof LedgerParameters] === 1])),
        maxRoundingDifferenceMst: Number(data.maxRoundingDifferenceMst ?? 0),
        checkVoucher: String(data.checkVoucher ?? 0),
        ...unstoredDefaults,
        abortErrorAccountDisplay: Boolean(data.abortErrorAccount),
      }}
      saveLabel={t('actions.save')}
      savedMessage={t('ledgerParameters.saved', 'General ledger parameters saved.')}
      yesLabel={t('common.yes', 'Yes')}
      noLabel={t('common.no', 'No')}
      readOnly={!canEdit}
      onSave={async (values) => {
        // Fields this page does not show (the error account) keep their stored value.
        const input: LedgerParameters = {
          ...data,
          ...Object.fromEntries(flags.map((f) => [f, values[f] ? 1 : 0])),
          maxRoundingDifferenceMst: Number(values.maxRoundingDifferenceMst ?? 0),
          checkVoucher: Number(values.checkVoucher ?? 0),
        } as LedgerParameters;
        cache.setQueryData(key, await ledgerParametersApi.save(input));
      }}
    />
  );
}
