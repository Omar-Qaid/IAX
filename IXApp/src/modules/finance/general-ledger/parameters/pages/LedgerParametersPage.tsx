import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SetupPage } from '@patterns/setup/SetupPage';
import type { SetupSectionConfig } from '@patterns/setup/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAuth } from '@core/auth/useAuth';
import { PERMISSIONS } from '@core/permissions/permissions';
import { ledgerParametersApi, type LedgerParameters } from '../ledgerParametersApi';
import { taxParametersApi } from '../../../tax/api/taxParametersApi';
import {
  taxParameterInput,
  taxParameterSections,
  taxParameterValues,
} from '../../../tax/config/taxParameterSections';
import { errorMessage } from '@core/errors/errorMessage';
import { LoadingState } from '@shared/components/feedback/LoadingState';
import { ErrorState } from '@shared/components/feedback/ErrorState';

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
  summaryAccountValues: 'sourceDocument',
  usePostingDefinitions: false,
  summarizeSettlementVoucher: false,
  enableInterestDistribution: false,
  fundingSources: '',
  autoPostInterestDistribution: true,
  enableBudgetAppropriation: false,
  enableEncumbrance: false,
  enablePreEncumbrance: false,
  generalBudgetReservations: false,
  ledgerStatementFormat: '',
  enableReverseCharge: false,
  reverseChargePurchTaxGroup: '',
  reverseChargeSalesTaxGroup: '',
  reverseChargeContactName: '',
  reverseChargeContactPhone: '',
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
  const canEditTax = hasPermission(PERMISSIONS.TAX_GROUP_EDIT);
  const cache = useQueryClient();
  const key = ['general-ledger', 'parameters', company] as const;
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => ledgerParametersApi.get(signal),
  });
  // The Sales tax tab edits TaxParameters, as in D365; the same data backs the sales tax parameters page.
  const taxKey = ['tax', 'parameters', company] as const;
  const taxQuery = useQuery({
    queryKey: taxKey,
    queryFn: ({ signal }) => taxParametersApi.get(signal),
  });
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
            {
              value: '1',
              label: t('ledgerParameters.checkVoucher.rejectDuplicate', 'Reject duplicate'),
            },
          ],
        },
        { ...field('checkContinuous', 'Check for continuous numbers'), column: 'general' },
        unstored('abortErrorAccountDisplay', 'Interrupt in case of error account', 'boolean', {
          column: 'penny',
        }),
        {
          ...field('maxRoundingDifferenceMst', 'Maximum penny difference', 'number'),
          column: 'penny',
        },
        unstored(
          'maxPennyRoundingReporting',
          'Maximum penny-rounding in the reporting currency',
          'number',
          {
            column: 'voucher',
          }
        ),
        {
          ...field(
            'allowMultipleTransactionsWithinOneVoucher',
            'Allow multiple transactions within one voucher'
          ),
          column: 'voucher',
        },
        unstored(
          'journalSortingDirection',
          'Journal sorting direction',
          'select',
          { column: 'voucher' },
          [
            { value: 'ascending', label: t('ledgerParameters.sorting.ascending', 'Ascending') },
            { value: 'descending', label: t('ledgerParameters.sorting.descending', 'Descending') },
          ]
        ),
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
        unstored(
          'projectAllowDimensionEdit',
          'Allow the financial dimensions to be edited',
          'boolean',
          {
            column: 'upload',
            group: t('ledgerParameters.groups.project', 'Project'),
          }
        ),
        unstored('enableCashControl', 'Enable cash control', 'boolean', {
          column: 'cash',
          group: t('ledgerParameters.groups.cashControl', 'Cash control validation'),
        }),
      ],
    },
    {
      id: 'accounting-rules',
      tab: 'ledger',
      title: t('ledgerParameters.sections.accountingRules', 'Accounting rules'),
      fields: [
        unstored(
          'summaryAccountValues',
          'Values used for summary account',
          'select',
          {
            column: 'dimensions',
            group: t('ledgerParameters.groups.financialDimensions', 'Financial dimensions'),
          },
          [
            {
              value: 'sourceDocument',
              label: t('ledgerParameters.summaryAccount.sourceDocument', 'Source document'),
            },
          ]
        ),
        {
          ...field('transactionReversalCorrection', 'Correction'),
          column: 'dimensions',
          group: t('ledgerParameters.groups.transactionReversal', 'Transaction reversal'),
        },
        {
          ...field('reverseOppositeSignAmounts', 'Reverse entries with opposite sign'),
          column: 'dimensions',
        },
        {
          ...field('limitedOpenFiscalPeriods', 'Limited open fiscal periods'),
          column: 'dimensions',
        },
        unstored('usePostingDefinitions', 'Use posting definitions', 'boolean', {
          column: 'rules',
          group: t('ledgerParameters.groups.accountingRulesToUse', 'Accounting rules to use'),
        }),
        unstored('summarizeSettlementVoucher', 'Summarize settlement voucher', 'boolean', {
          column: 'rules',
        }),
        unstored('enableInterestDistribution', 'Enable interest distribution', 'boolean', {
          column: 'interest',
          group: t('ledgerParameters.groups.interestDistribution', 'Interest distribution posting'),
        }),
        unstored('fundingSources', 'Funding sources', 'text', { column: 'funding' }),
        unstored(
          'autoPostInterestDistribution',
          'Automatically post interest distribution',
          'boolean',
          {
            column: 'funding',
          }
        ),
        unstored('enableBudgetAppropriation', 'Enable budget appropriation', 'boolean', {
          column: 'commitment',
          group: t('ledgerParameters.groups.commitmentAccounting', 'Commitment accounting'),
        }),
        unstored('enableEncumbrance', 'Enable encumbrance process', 'boolean', {
          column: 'commitment',
        }),
        unstored('enablePreEncumbrance', 'Enable pre-encumbrance process', 'boolean', {
          column: 'commitment',
        }),
        unstored('generalBudgetReservations', 'General budget reservations', 'boolean', {
          column: 'commitment',
        }),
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
      fields: [
        unstored(
          'ledgerStatementFormat',
          'General ledger statement by main account format mapping',
          'select',
          {
            column: 'financialReporting',
            group: t('ledgerParameters.groups.financialReporting', 'Financial reporting'),
          }
        ),
      ],
    },
    ...taxParameterSections(t, 'sales-tax').map((section) => ({
      ...section,
      fields: section.fields.map((taxField) =>
        canEditTax ? taxField : { ...taxField, disabled: true }
      ),
    })),
    {
      id: 'reverse-charge',
      tab: 'reverse-charge',
      title: t('ledgerParameters.tabs.reverse-charge', 'Reverse charge'),
      note: t(
        'ledgerParameters.notes.reverseCharge',
        'Reverse charge is outside the basic sales tax scope.'
      ),
      fields: [
        unstored('enableReverseCharge', 'Enable reverse charge', 'boolean', {
          column: 'setup',
          group: t('ledgerParameters.groups.setup', 'Setup'),
        }),
        unstored('reverseChargePurchTaxGroup', 'Purchase order sales tax group', 'select', {
          column: 'taxGroup',
          group: t(
            'ledgerParameters.groups.reverseChargeTaxGroup',
            'Reverse charge sales tax group'
          ),
        }),
        unstored('reverseChargeSalesTaxGroup', 'Sales order sales tax group', 'select', {
          column: 'taxGroup',
        }),
        unstored('reverseChargeContactName', 'Name', 'text', {
          column: 'contact',
          group: t('ledgerParameters.groups.contactDetails', 'Contact details'),
        }),
        unstored('reverseChargeContactPhone', 'Telephone number', 'text', { column: 'contact' }),
      ],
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
    ['sales-tax', 'Sales tax', 'Set up sales tax and sales tax group information'],
    ['withholding-tax', 'Withholding tax'],
    ['inventory-dimensions', 'Inventory dimensions'],
    ['reverse-charge', 'Reverse charge', 'Set up reverse charge information'],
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
  if (query.isLoading || taxQuery.isLoading) return <LoadingState />;
  if (query.error || !query.data || taxQuery.error || !taxQuery.data)
    return (
      <ErrorState
        message={errorMessage(query.error ?? taxQuery.error, t('errors.generic'))}
        onRetry={() => void Promise.all([query.refetch(), taxQuery.refetch()])}
      />
    );
  const data = query.data;
  const taxValues = taxParameterValues(taxQuery.data);
  const flags = sections
    .flatMap((s) => s.fields.map((f) => f.name))
    .filter(
      (n) =>
        !numberFields.includes(n as never) &&
        !selectFields.includes(n as never) &&
        !(n in unstoredDefaults) &&
        !(n in taxValues)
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
        ...taxValues,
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
        if (canEditTax)
          cache.setQueryData(taxKey, await taxParametersApi.save(taxParameterInput(values)));
      }}
    />
  );
}
