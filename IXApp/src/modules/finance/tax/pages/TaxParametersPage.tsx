import React from 'react';
import { Alert, Box, CircularProgress } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SetupPage } from '@patterns/setup/SetupPage';
import type { SetupSectionConfig } from '@patterns/setup/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAuth } from '@core/auth/useAuth';
import { PERMISSIONS } from '@core/permissions/permissions';
import { taxParametersApi, type TaxParameters } from '../api/taxParametersApi';

const flags = [
  'checkIntersection',
  'journalInclTax',
  'conditionalTax',
  'cashDiscOnInvoice',
  'delayTaxCalculation',
  'taxOnOverpayment',
  'mandatoryTaxDirection',
] as const;
const choices = ['taxCalculationDateType', 'calculatePrinciple', 'taxObligationCompany', 'taxCurConvPath'] as const;
/** Options the basic sales tax engine does not calculate: read-only, and refused by the API. */
const notCalculated = new Set<string>([
  'conditionalTax',
  'taxLessCashDisc',
  'reverseOnCashDisc',
  'cashDiscOnInvoice',
  'delayTaxCalculation',
  'taxOnOverpayment',
  'mandatoryTaxDirection',
  'calculatePrinciple',
  'taxObligationCompany',
  'taxCurConvPath',
]);

/** D365 General ledger parameters > Sales tax (TaxParameters). */
export function TaxParametersPage(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  return <CompanyTaxParameters key={company} company={company} />;
}

function CompanyTaxParameters({ company }: { company: string }): React.ReactElement {
  const { t } = useAppTranslation();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.TAX_GROUP_EDIT);
  const cache = useQueryClient();
  const key = ['tax', 'parameters', company] as const;
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => taxParametersApi.get(signal) });
  const label = (name: string, fallback: string) => t(`taxParameters.fields.${name}`, fallback);
  const boolean = (name: string, fallback: string) => ({
    name,
    label: label(name, fallback),
    type: 'boolean' as const,
    disabled: notCalculated.has(name),
  });
  const select = (name: string, fallback: string, options: string[]) => ({
    name,
    label: label(name, fallback),
    type: 'select' as const,
    disabled: notCalculated.has(name),
    options: options.map((text, value) => ({ value: String(value), label: text })),
  });
  const sections: SetupSectionConfig[] = [
    {
      id: 'general',
      title: t('taxParameters.sections.general', 'General'),
      fields: [
        boolean('checkIntersection', 'Check intersection of sales tax groups'),
        boolean('journalInclTax', 'Amounts include sales tax (journals)'),
        boolean('reverseOnCashDisc', 'Reverse sales tax on cash discount'),
        boolean('taxLessCashDisc', 'Calculate sales tax after cash discount'),
        select('taxCalculationDateType', 'Calculation date type', ['Invoice date', 'Delivery date', 'Document date']),
        select('calculatePrinciple', 'Calculation method', ['Total', 'Line']),
        select('taxCurConvPath', 'Currency conversion path', ['Accounting currency', 'Reporting currency']),
        select('taxObligationCompany', 'Sales tax obligation company', ['Destination', 'Source']),
      ],
    },
    {
      id: 'not-calculated',
      title: t('taxParameters.sections.notCalculated', 'Not calculated (basic scope)'),
      fields: [
        boolean('conditionalTax', 'Conditional sales tax'),
        boolean('cashDiscOnInvoice', 'Cash discount on invoice amount'),
        boolean('delayTaxCalculation', 'Delay sales tax calculation'),
        boolean('taxOnOverpayment', 'Sales tax on overpayment'),
        boolean('mandatoryTaxDirection', 'Mandatory sales tax direction'),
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
  return (
    <SetupPage
      title={t('taxParameters.title', 'Sales tax parameters')}
      viewLabel={t('pages.customerParameters.standardView')}
      optionsLabel={t('customerCommands.options')}
      navigationItems={sections.map((section) => ({ id: section.id, label: section.title }))}
      sections={sections}
      initialValues={{
        ...Object.fromEntries(flags.map((f) => [f, data[f] === 1])),
        ...Object.fromEntries(choices.map((f) => [f, String(data[f])])),
      }}
      saveLabel={t('actions.save')}
      savedMessage={t('taxParameters.saved', 'Sales tax parameters saved.')}
      yesLabel={t('common.yes', 'Yes')}
      noLabel={t('common.no', 'No')}
      readOnly={!canEdit}
      onSave={async (values) => {
        const input = {
          ...Object.fromEntries(flags.map((f) => [f, values[f] ? 1 : 0])),
          ...Object.fromEntries(choices.map((f) => [f, Number(values[f] ?? 0)])),
        } as unknown as TaxParameters;
        cache.setQueryData(key, await taxParametersApi.save(input));
      }}
    />
  );
}
