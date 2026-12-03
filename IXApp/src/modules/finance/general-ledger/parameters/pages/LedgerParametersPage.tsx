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
  const field = (name: keyof LedgerParameters, fallback: string, type: 'boolean' | 'number' = 'boolean') => ({
    name,
    label: t(`ledgerParameters.fields.${name}`, fallback),
    type,
    disabled: readOnlyFields.has(name),
  });
  const sections: SetupSectionConfig[] = [
    {
      id: 'ledger',
      title: t('ledgerParameters.sections.ledger', 'Ledger'),
      fields: [
        field('checkVoucher', 'Check for voucher used'),
        field('checkContinuous', 'Check for continuous numbers'),
        field('transactionReversalCorrection', 'Transaction reversal as correction'),
        field('checkJournalizing', 'Check journalizing'),
        field('allowMultipleTransactionsWithinOneVoucher', 'Allow multiple transactions within one voucher'),
        field('reverseOppositeSignAmounts', 'Reverse entries with opposite sign'),
        field('limitedOpenFiscalPeriods', 'Limited open fiscal periods'),
        field('maxRoundingDifferenceMst', 'Maximum penny rounding (accounting currency)', 'number'),
      ],
    },
    {
      id: 'settlement',
      title: t('ledgerParameters.sections.settlement', 'Ledger settlement'),
      fields: [
        field('enableLedgerSettlement', 'Enable ledger settlement'),
        field('enableLedgerSettlementPartialSettlement', 'Allow partial settlement'),
      ],
    },
    {
      id: 'year-end',
      title: t('ledgerParameters.sections.yearEnd', 'Fiscal year close'),
      fields: [
        field('periodClosingPosting', 'Post closing transactions'),
        field('deleteOpening', 'Delete existing year-end entries when re-closing'),
        field('openingVoucher', 'Opening voucher per fiscal year'),
        field('yearClosed', 'Year closed'),
      ],
    },
  ];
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
  const flags = sections.flatMap((s) => s.fields.map((f) => f.name)).filter((n) => !numberFields.includes(n as never));
  return (
    <SetupPage
      title={t('ledgerParameters.title', 'General ledger parameters')}
      viewLabel={t('pages.customerParameters.standardView')}
      optionsLabel={t('customerCommands.options')}
      navigationItems={sections.map((section) => ({ id: section.id, label: section.title }))}
      sections={sections}
      initialValues={{
        ...Object.fromEntries(flags.map((f) => [f, data[f as keyof LedgerParameters] === 1])),
        maxRoundingDifferenceMst: Number(data.maxRoundingDifferenceMst ?? 0),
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
        } as LedgerParameters;
        cache.setQueryData(key, await ledgerParametersApi.save(input));
      }}
    />
  );
}
