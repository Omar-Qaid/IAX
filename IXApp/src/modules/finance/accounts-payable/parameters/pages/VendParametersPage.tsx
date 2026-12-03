import React from 'react';
import { Alert, Button, CircularProgress } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { usePermission } from '@core/permissions/usePermission';
import { PERMISSIONS } from '@core/permissions/permissions';
import { SetupPage } from '@patterns/setup/SetupPage';
import type { SetupFieldConfig, SetupSectionConfig } from '@patterns/setup/types';
import {
  vendorParametersApi as api,
  vendorParameterValues,
  vendorParameterNumbers,
  type VendorParameters,
} from '../api/vendorParametersApi';

export function VendParametersPage(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  return <CompanyParameters key={company} company={company} />;
}
function CompanyParameters({ company }: { company: string }): React.ReactElement {
  const { t } = useAppTranslation();
  const query = useQuery({
    queryKey: ['vendor-parameters', company],
    queryFn: ({ signal }) => api.get(company, signal),
  });
  if (query.isLoading) return <CircularProgress aria-label={t('common.loading')} />;
  if (query.error || !query.data)
    return (
      <Alert
        severity={query.error ? 'error' : 'info'}
        action={<Button onClick={() => void query.refetch()}>{t('actions.refresh')}</Button>}
      >
        {query.error?.message ?? t('customerParameterSettings.notConfigured')}
      </Alert>
    );
  return <ParametersForm key={query.data.recId} record={query.data} company={company} />;
}
function ParametersForm({
  record,
  company,
}: {
  record: VendorParameters;
  company: string;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const cache = useQueryClient();
  const latest = React.useRef(record);
  const canEdit = usePermission(PERMISSIONS.VENDOR_PARAMETERS_EDIT).hasPermission;
  const label = (name: string) => t(`vendorParameters.${name}`);
  const field = (name: string, type: SetupFieldConfig['type']): SetupFieldConfig => ({
    name,
    label: label(name),
    type,
  });
  const select = (name: string, options: string[]): SetupFieldConfig => ({
    ...field(name, 'select'),
    options: options.map((key, value) => ({ value: String(value), label: label(key) })),
  });
  const sections: SetupSectionConfig[] = [
    { id: 'general', title: t('common.general'), fields: [field('mandatoryTaxGroup', 'boolean')] },
    {
      id: 'ledger',
      title: label('ledger'),
      fields: [field('postingProfile', 'text'), field('advancePostingProfile', 'text')],
    },
    {
      id: 'invoice',
      title: label('invoice'),
      fields: [
        select('checkInvoice', [
          'noDuplicate',
          'noDuplicateInYear',
          'acceptDuplicate',
          'warnDuplicate',
        ]),
      ],
    },
    {
      id: 'matching',
      title: label('matching'),
      fields: [
        field('useInvoiceMatching', 'boolean'),
        field('useTotalPriceMatching', 'boolean'),
        select('matchingPolicy', ['none', 'twoWay', 'threeWay']),
        field('matchingPolicyAllowOverride', 'boolean'),
        field('totalPriceTolerancePercentage', 'number'),
        field('useExtendedPriceMatching', 'boolean'),
        field('extendedPriceTolerancePercentage', 'number'),
        field('extendedPriceToleranceAmount', 'number'),
      ],
    },
  ];
  return (
    <SetupPage
      title={label('title')}
      viewLabel={t('common.standardView')}
      optionsLabel={t('actions.options')}
      saveLabel={t('actions.save')}
      yesLabel={t('common.yes')}
      noLabel={t('common.no')}
      savedMessage={t('customerParameters.saved')}
      initialValues={vendorParameterValues(record)}
      sections={sections}
      readOnly={!canEdit}
      navigationItems={sections.map((section) => ({ id: section.id, label: section.title }))}
      onSave={async (values) => {
        if (!canEdit) throw new Error(t('customerParameterSettings.readOnly'));
        if (vendorParameterNumbers.some((name) => !Number.isFinite(Number(values[name]))))
          throw new Error(t('validation.invalidNumber'));
        const saved = await api.save(latest.current, values);
        latest.current = saved;
        cache.setQueryData(['vendor-parameters', company], saved);
      }}
    />
  );
}
