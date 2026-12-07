import React from 'react';
import { Alert, Box, Button, CircularProgress } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SetupPage } from '@patterns/setup/SetupPage';
import type { SetupFieldConfig, SetupSectionConfig } from '@patterns/setup/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAuth } from '@core/auth/useAuth';
import { PERMISSIONS } from '@core/permissions/permissions';
import {
  customerParametersApi,
  parameterTextFields,
  parameterValues,
  CUSTOMER_PARAMETER_READ_ONLY_VALUES,
  type CustomerParametersRecord,
} from '../api/customerParametersApi';
import { salesParametersApi, type SalesParametersRecord } from '../api/salesParametersApi';

/** D365 Accounts receivable parameters: each navigation item is a tab holding FastTabs. */
const tabs = [
  'general',
  'updates',
  'project',
  'summaryUpdate',
  'shipments',
  'ledgerAndSalesTax',
  'settlement',
  'directDebit',
  'creditCard',
  'creditManagement',
  'collections',
  'collectionsAutomation',
  'deductions',
  'prices',
  'electronicDocuments',
  'inventoryDimensions',
  'rebateProgram',
  'marginAlerts',
  'numberSequences',
  'warehouseManagement',
] as const;

export function CustParametersPage(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  return <CompanyParameters key={company} company={company} />;
}

function CompanyParameters({ company }: { company: string }): React.ReactElement {
  const { t } = useAppTranslation();
  const parameters = useQuery({
    queryKey: ['accounts-receivable', 'customer-parameters', company] as const,
    queryFn: ({ signal }) => customerParametersApi.get(company, signal),
  });
  const sales = useQuery({
    queryKey: ['accounts-receivable', 'sales-parameters', company] as const,
    queryFn: ({ signal }) => salesParametersApi.get(company, signal),
  });
  if (parameters.isLoading || sales.isLoading)
    return (
      <Box sx={{ p: 2 }}>
        <CircularProgress aria-label={t('common.loading', 'Loading')} />
      </Box>
    );
  const error = parameters.error ?? sales.error;
  if (error || !parameters.data)
    return (
      <Box sx={{ p: 2 }}>
        <Alert severity={error ? 'error' : 'info'}>
          {error instanceof Error ? error.message : t('customerParameterSettings.notConfigured')}
          <Button
            onClick={() => {
              void parameters.refetch();
              void sales.refetch();
            }}
          >
            {t('actions.refresh', 'Refresh')}
          </Button>
        </Alert>
      </Box>
    );
  return (
    <ParametersForm
      key={parameters.data.recId}
      company={company}
      record={parameters.data}
      salesRecord={sales.data ?? null}
    />
  );
}

function ParametersForm({
  company,
  record,
  salesRecord,
}: {
  company: string;
  record: CustomerParametersRecord;
  salesRecord: SalesParametersRecord | null;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.CUSTOMER_PARAMETERS_EDIT);
  const cache = useQueryClient();
  const latest = React.useRef(record);
  const latestSales = React.useRef(salesRecord);
  const label = React.useCallback(
    (name: string) => t(`customerParameterSettings.fields.${name}`),
    [t]
  );
  const sections = React.useMemo<SetupSectionConfig[]>(() => {
    const field = (name: string, type: SetupFieldConfig['type']): SetupFieldConfig => ({
      name,
      label: label(name),
      type,
    });
    /** A setting with no engine in this system: shown read-only with its effective value, never saved. */
    const readOnly = (
      name: string,
      type: SetupFieldConfig['type'],
      options?: string[]
    ): SetupFieldConfig => ({
      ...field(name, type),
      ...(options
        ? {
            options: options.map((key) => ({
              value: key,
              label: key ? t(`customerParameterSettings.options.${key}`) : '',
            })),
          }
        : {}),
      disabled: true,
    });
    const priceDateOptions = [
      ...(salesRecord
        ? []
        : [{ value: '', label: t('customerParameterSettings.options.orderDate') }]),
      { value: '0', label: t('customerParameterSettings.options.today') },
      { value: '1', label: t('customerParameterSettings.options.deliveryDate') },
    ];
    const note = (id: string, tab: (typeof tabs)[number], title: string, text: string) => ({
      id,
      tab,
      title,
      fields: [],
      note: text,
    });
    return [
      {
        id: 'general-customer',
        tab: 'general',
        title: t('customerParameterSettings.sections.customer'),
        fields: [
          readOnly('invoiceTaxExemptNumberRequirement', 'select', ['none']),
          readOnly('oneTimeCustomerAccount', 'select', ['']),
          field('minRefund', 'number'),
          readOnly('taxExemptNumberRequirement', 'select', ['none']),
          field('mandatoryTaxGroup', 'boolean'),
          readOnly('defaultCustTransFilter', 'select', ['all']),
          readOnly('suppressPaymentScheduleDepreciation', 'boolean'),
          readOnly('assignEmployeeResponsible', 'boolean'),
          readOnly('preventCopyingRegistrationNumber', 'boolean'),
        ],
      },
      {
        id: 'general-sales-defaults',
        tab: 'general',
        title: t('customerParameterSettings.sections.salesDefaultValues'),
        fields: [
          readOnly('orderType', 'select', ['salesOrder']),
          readOnly('salesOrderPool', 'select', ['']),
          readOnly('salesOrigin', 'select', ['']),
          readOnly('autoBatchReservation', 'boolean'),
          readOnly('invoiceTimeZone', 'select', ['legalEntity']),
          readOnly('freeTextInvoiceTimeZone', 'select', ['legalEntity']),
          readOnly('periodOfValidity', 'number'),
          readOnly('reservation', 'select', ['manual']),
          readOnly('salesOriginEnterprisePortal', 'select', ['']),
          readOnly('salesDocumentTimeZone', 'select', ['user']),
          readOnly('packingSlipTimeZone', 'select', ['legalEntity']),
          readOnly('deferDirectDeliveryChains', 'boolean'),
        ],
      },
      {
        id: 'general-sales-setup',
        tab: 'general',
        title: t('customerParameterSettings.sections.salesSetup'),
        fields: [
          readOnly('markOrderAsVoided', 'boolean'),
          readOnly('promptQuantityOnPosting', 'boolean'),
          readOnly('onHoldSalesStatus', 'select', ['']),
          readOnly('promptForItemList', 'boolean'),
          readOnly('promptForCustomerInformation', 'boolean'),
          readOnly('useBillingClassifications', 'boolean'),
          readOnly('maxSalesOrdersForPosting', 'number'),
          readOnly('defaultNoteType', 'select', ['']),
          readOnly('returnOrderValidityDays', 'number'),
          readOnly('copyNotesToSalesOrder', 'boolean'),
          field('returnOrdersReasonReq', 'boolean'),
          // Need D365 ReasonTableRef to store the chosen reason: the API refuses Yes.
          readOnly('cancelPaymentReasonReq', 'boolean'),
          readOnly('transReversalReasonReq', 'boolean'),
          readOnly('creditNoteReasonReq', 'boolean'),
        ],
      },
      {
        id: 'general-sales-quotations',
        tab: 'general',
        title: t('customerParameterSettings.sections.salesQuotations'),
        fields: [
          readOnly('quotationTypeCustomer', 'select', ['']),
          readOnly('daysCampaignExpires', 'number'),
          readOnly('daysBeforeFollowUp', 'number'),
        ],
      },
      {
        id: 'updates-packing-slip',
        tab: 'updates',
        title: t('customerParameterSettings.sections.packingSlip'),
        fields: [field('postPackingSlip', 'boolean')],
      },
      {
        id: 'ledger-posting',
        tab: 'ledgerAndSalesTax',
        title: t('customerParameterSettings.sections.posting'),
        fields: [field('postingProfile', 'text')],
      },
      {
        id: 'ledger-prepayment',
        tab: 'ledgerAndSalesTax',
        title: t('customerParameterSettings.sections.prepayment'),
        fields: [field('taxOnPrepayment', 'boolean'), field('prepaymentPostingProfile', 'text')],
      },
      {
        id: 'settlement-settlement',
        tab: 'settlement',
        title: t('customerParameterSettings.sections.settlement'),
        fields: [field('autoSettle', 'boolean')],
      },
      note(
        'credit-management',
        'creditManagement',
        t('customerParameterSettings.sections.creditLimits'),
        t('customerParameterSettings.creditManagementNote')
      ),
      {
        id: 'prices-trade-agreements',
        tab: 'prices',
        title: t('customerParameterSettings.sections.tradeAgreements'),
        fields: [
          { ...field('priceDateType', 'select'), options: priceDateOptions },
          field('priceDiscSearchPrice', 'boolean'),
          field('priceDiscSearchLineDisc', 'boolean'),
          field('priceDiscSearchMultilineDisc', 'boolean'),
          field('priceDiscSearchTotalDisc', 'boolean'),
        ],
      },
    ];
  }, [label, salesRecord, t]);
  const navigationItems = tabs.map((id) => ({
    id,
    label: t(`customerParameterSettings.tabs.${id}`),
    description: t(`customerParameterSettings.tabDescriptions.${id}`),
  }));
  const initialPriceDateType = salesRecord ? String(salesRecord.priceDateType ?? 0) : '';
  return (
    <SetupPage
      title={t('pages.customerParameters.title')}
      viewLabel={t('pages.customerParameters.standardView')}
      optionsLabel={t('customerCommands.options')}
      navigationItems={navigationItems}
      sections={sections}
      initialValues={{
        ...CUSTOMER_PARAMETER_READ_ONLY_VALUES,
        ...parameterValues(record),
        priceDateType: initialPriceDateType,
      }}
      saveLabel={t('actions.save')}
      savedMessage={t('customerParameters.saved')}
      yesLabel={t('common.yes', 'Yes')}
      noLabel={t('common.no', 'No')}
      readOnly={!canEdit}
      emptyTabMessage={t('customerParameterSettings.notAvailable')}
      headerContent={
        !canEdit && <Alert severity="info">{t('customerParameterSettings.readOnly')}</Alert>
      }
      onSave={async (values) => {
        if (!canEdit) throw new Error(t('customerParameterSettings.readOnly'));
        for (const name of parameterTextFields) {
          if (String(values[name] ?? '').length > 10)
            throw new Error(
              t('customerParameterSettings.tooLong', { field: label(name), max: 10 })
            );
        }
        const minRefund = Number(values.minRefund);
        if (!Number.isFinite(minRefund) || minRefund < 0)
          throw new Error(t('customerParameterSettings.invalidMinRefund'));
        const saved = await customerParametersApi.save(latest.current, values);
        latest.current = saved;
        cache.setQueryData(['accounts-receivable', 'customer-parameters', company], saved);
        const priceDateType = String(values.priceDateType ?? '');
        const currentPriceDateType = latestSales.current
          ? String(latestSales.current.priceDateType ?? 0)
          : '';
        if (priceDateType !== '' && priceDateType !== currentPriceDateType) {
          const sales = await salesParametersApi.savePriceDateType(
            company,
            latestSales.current,
            Number(priceDateType)
          );
          latestSales.current = sales;
          cache.setQueryData(['accounts-receivable', 'sales-parameters', company], sales);
        }
      }}
    />
  );
}
