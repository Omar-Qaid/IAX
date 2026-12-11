import { ErrorState } from '@shared/components/feedback/ErrorState';
import { LoadingState } from '@shared/components/feedback/LoadingState';
import React from 'react';
import { errorMessage } from '@core/errors/errorMessage';
import { Alert, Button } from '@mui/material';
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
  VENDOR_PARAMETER_READ_ONLY_VALUES,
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
  if (query.isLoading) return <LoadingState />;
  if (query.error)
    return (
      <ErrorState
        message={errorMessage(query.error, t('errors.generic'))}
        onRetry={() => void query.refetch()}
      />
    );
  // Not configured is a business state, not a failure, so it keeps its own message.
  if (!query.data)
    return (
      <Alert
        severity="info"
        action={<Button onClick={() => void query.refetch()}>{t('actions.refresh')}</Button>}
      >
        {t('customerParameterSettings.notConfigured')}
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
  /** A setting with no engine in this system: shown read-only with its effective value, never saved. */
  const readOnlyField = (name: string, type: SetupFieldConfig['type'], options?: string[]) => ({
    ...field(name, type),
    ...(options
      ? {
          options: options.map((key) => ({
            value: key,
            label: key ? label(`options.${key}`) : '',
          })),
        }
      : {}),
    disabled: true,
  });
  const notAvailable = label('notAvailable');
  // D365 Accounts payable parameters: each navigation item is a tab holding FastTabs.
  const tabs = [
    'general',
    'invoice',
    'invoiceValidation',
    'ledgerAndSalesTax',
    'creditRating',
    'settlement',
    'brokerAndRoyalty',
    'electronicDocuments',
    'numberSequences',
    'vendorInvoiceAutomation',
    'poInvoiceMatchingValidation',
  ] as const;
  const sections: SetupSectionConfig[] = [
    {
      id: 'general-general',
      tab: 'general',
      title: t('common.general'),
      fields: [readOnlyField('markPoNotCalculated', 'boolean')],
    },
    {
      id: 'general-defaults',
      tab: 'general',
      title: label('defaultValues'),
      fields: [readOnlyField('exchangeRateDate', 'select', ['postingDate', 'documentDate'])],
    },
    {
      id: 'general-vendor',
      tab: 'general',
      title: label('vendor'),
      fields: [
        readOnlyField('oneTimeVendorAccount', 'select', ['']),
        readOnlyField('taxExemptNumberRequirement', 'select', ['none']),
        field('mandatoryTaxGroup', 'boolean'),
        readOnlyField('defaultVendTransFilter', 'select', ['all']),
        readOnlyField('preventDuplicateFederalTaxIds', 'boolean'),
        readOnlyField('requireSwiftIban', 'boolean'),
        readOnlyField('preventCopyingRegistrationNumber', 'boolean'),
      ],
    },
    {
      id: 'general-product-receipt',
      tab: 'general',
      title: label('productReceipt'),
      fields: [field('postPackingSlip', 'boolean')],
    },
    ...(['vendorApproval', 'vendorBankAccountApproval', 'purchaseOrderWorkflow'] as const).map(
      (name): SetupSectionConfig => ({
        id: `general-${name}`,
        tab: 'general',
        title: label(name),
        fields: [],
        note: notAvailable,
        defaultExpanded: false,
      })
    ),
    {
      id: 'invoice-invoice',
      tab: 'invoice',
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
      id: 'invoice-validation',
      tab: 'invoiceValidation',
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
    {
      id: 'ledger-posting',
      tab: 'ledgerAndSalesTax',
      title: label('posting'),
      fields: [field('postingProfile', 'text'), field('advancePostingProfile', 'text')],
    },
  ];
  const navigationItems = tabs.map((id) => ({
    id,
    label: label(`tabs.${id}`),
    description: label(`tabDescriptions.${id}`),
  }));
  return (
    <SetupPage
      title={label('title')}
      viewLabel={t('common.standardView')}
      optionsLabel={t('actions.options')}
      saveLabel={t('actions.save')}
      yesLabel={t('common.yes')}
      noLabel={t('common.no')}
      savedMessage={t('customerParameters.saved')}
      initialValues={{ ...VENDOR_PARAMETER_READ_ONLY_VALUES, ...vendorParameterValues(record) }}
      sections={sections}
      readOnly={!canEdit}
      navigationItems={navigationItems}
      emptyTabMessage={notAvailable}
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
