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
  parameterBooleanFields,
  parameterValues,
  type CustomerParametersRecord,
} from '../api/customerParametersApi';

/**
 * Fields that are not D365 CustParameters fields and that no operation reads: read-only, and the
 * API refuses a value (see the AR GAP-IMPLEMENTATION-SETTINGS.md).
 */
const unsupportedFields = new Set<string>([
  // Need D365 ReasonTableRef to store the reason.
  'cancelPaymentReasonReq',
  'transReversalReasonReq',
  'creditNoteReasonReq',
  'dlvReasonId',
  'invoiceJournalName',
  'packingSlipJournalName',
  'custNumSeqGroup',
  'priceDiscJournalNamePrice',
  'priceDiscJournalNameLineDisc',
  'priceDiscJournalNameMultilineDisc',
  'priceDiscJournalNameTotalDisc',
  'priceDiscMandatory',
]);

export function CustParametersPage(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  return <CompanyParameters key={company} company={company} />;
}

function CompanyParameters({ company }: { company: string }): React.ReactElement {
  const { t } = useAppTranslation();
  const queryKey = ['accounts-receivable', 'customer-parameters', company] as const;
  const parameters = useQuery({
    queryKey,
    queryFn: ({ signal }) => customerParametersApi.get(company, signal),
  });
  if (parameters.isLoading)
    return (
      <Box sx={{ p: 2 }}>
        <CircularProgress aria-label={t('common.loading', 'Loading')} />
      </Box>
    );
  if (parameters.error || !parameters.data)
    return (
      <Box sx={{ p: 2 }}>
        <Alert severity={parameters.error ? 'error' : 'info'}>
          {parameters.error instanceof Error
            ? parameters.error.message
            : t('customerParameterSettings.notConfigured')}
          <Button onClick={() => void parameters.refetch()}>
            {t('actions.refresh', 'Refresh')}
          </Button>
        </Alert>
      </Box>
    );
  return <ParametersForm key={parameters.data.recId} company={company} record={parameters.data} />;
}

function ParametersForm({
  company,
  record,
}: {
  company: string;
  record: CustomerParametersRecord;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.CUSTOMER_PARAMETERS_EDIT);
  const cache = useQueryClient();
  const latest = React.useRef(record);
  const sections = React.useMemo<SetupSectionConfig[]>(() => {
    const text = (names: readonly string[]) =>
      names.map((name) => ({
        name,
        label: t(`customerParameterSettings.fields.${name}`),
        type: 'text' as const,
        disabled: unsupportedFields.has(name),
      }));
    const field = (
      name: string,
      type: SetupFieldConfig['type'],
      fallback?: string
    ): SetupFieldConfig => ({
      name,
      label: t(`customerParameterSettings.fields.${name}`, fallback ?? name),
      type,
      disabled: unsupportedFields.has(name),
    });
    const section = (
      tab: string,
      id: string,
      title: string,
      fields: SetupFieldConfig[]
    ): SetupSectionConfig => ({
      tab,
      id,
      title: t(`customerParameterSettings.sections.${id}`, title),
      fields,
    });
    // D365 CustParameters: each navigation tab holds its FastTabs.
    return [
      section('general', 'customer', 'Customer', [
        ...text(['paymTermId', 'paymMode', 'currencyCode']),
        field('minRefund', 'number', 'Minimum reimbursement'),
        field('mandatoryTaxGroup', 'boolean', 'Sales tax group mandatory'),
      ]),
      section(
        'general',
        'sales-defaults',
        'Sales default values',
        text(['dlvMode', 'dlvReasonId'])
      ),
      section(
        'general',
        'reasons',
        'Reasons',
        (
          [
            ['returnOrdersReasonReq', 'Reason code required for return orders'],
            ['cancelPaymentReasonReq', 'Reason for payment cancellation required'],
            ['transReversalReasonReq', 'Reason for transaction reversal required'],
            ['creditNoteReasonReq', 'Reason for credit note required'],
          ] as const
        ).map(([name, fallback]) => field(name, 'boolean', fallback))
      ),
      section(
        'updates',
        'invoice',
        'Invoice',
        text(['invoiceJournalName', 'packingSlipJournalName'])
      ),
      section('ledger', 'ledger', 'Ledger', text(['postingProfile', 'prepaymentPostingProfile'])),
      section('ledger', 'sales-tax', 'Sales tax', [
        ...text(['taxGroup']),
        field('taxOnPrepayment', 'boolean'),
      ]),
      section('settlement', 'settlement', 'Settlement', [
        field('autoSettle', 'boolean', 'Automatic settlement'),
      ]),
      section('credit', 'credit-limits', 'Credit limits', [
        { ...field('creditLimit', 'number'), disabled: true },
      ]),
      section('prices', 'trade-agreement-search', 'Trade agreement search', [
        ...parameterBooleanFields.slice(1, 6).map((name) => field(name, 'boolean')),
        ...text(parameterTextFields.slice(11)),
      ]),
      section(
        'number-sequences',
        'number-sequences',
        'Number sequences',
        text(['custNumSeqGroup'])
      ),
    ];
  }, [t]);
  /** The form's navigation tabs in D365's order; tabs without basic settings show the empty message. */
  const navigationItems = [
    ['general', 'General', 'Set up requirements for sales order approval and customer information'],
    ['updates', 'Updates', 'Set up invoice and packing slip updates'],
    ['ledger', 'Ledger and sales tax', 'Set up ledger and sales tax posting'],
    ['settlement', 'Settlement', 'Set up settlement of customer transactions'],
    ['credit', 'Credit management'],
    ['collections', 'Collections'],
    ['prices', 'Prices', 'Set up how prices and discounts are found'],
    ['number-sequences', 'Number sequences'],
  ].map(([id, label, description]) => ({
    id,
    label: t(`customerParameterSettings.tabs.${id}`, label),
    description: description
      ? t(`customerParameterSettings.tabDescriptions.${id}`, description)
      : undefined,
  }));
  return (
    <SetupPage
      title={t('pages.customerParameters.title')}
      viewLabel={t('pages.customerParameters.standardView')}
      optionsLabel={t('customerCommands.options')}
      navigationItems={navigationItems}
      emptyTabMessage={t(
        'customerParameterSettings.emptyTab',
        'These settings are outside the basic accounts receivable scope.'
      )}
      sections={sections}
      initialValues={parameterValues(record)}
      saveLabel={t('actions.save')}
      savedMessage={t('customerParameters.saved')}
      yesLabel={t('common.yes', 'Yes')}
      noLabel={t('common.no', 'No')}
      readOnly={!canEdit}
      headerContent={
        !canEdit && <Alert severity="info">{t('customerParameterSettings.readOnly')}</Alert>
      }
      onSave={async (values) => {
        if (!canEdit) throw new Error(t('customerParameterSettings.readOnly'));
        for (const field of parameterTextFields) {
          const max = field === 'currencyCode' ? 3 : 10;
          if (String(values[field] ?? '').length > max)
            throw new Error(
              t('customerParameterSettings.tooLong', {
                field: t(`customerParameterSettings.fields.${field}`),
                max,
              })
            );
        }
        if (!Number.isFinite(Number(values.creditLimit)))
          throw new Error(t('customerParameterSettings.invalidCreditLimit'));
        const saved = await customerParametersApi.save(latest.current, values);
        latest.current = saved;
        cache.setQueryData(['accounts-receivable', 'customer-parameters', company], saved);
      }}
    />
  );
}
