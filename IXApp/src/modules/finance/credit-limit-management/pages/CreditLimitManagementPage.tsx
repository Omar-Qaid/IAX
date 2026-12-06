import React from 'react';
import { Alert, Box, CircularProgress, Typography } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SetupPage } from '@patterns/setup/SetupPage';
import type { SetupSectionConfig } from '@patterns/setup/types';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAuth } from '@core/auth/useAuth';
import { PERMISSIONS } from '@core/permissions/permissions';
import {
  creditLimitApi,
  type CreditLimitParameters,
  type CustomerCredit,
} from '../api/creditLimitApi';

/** Credit limit management: D365 basic customer credit limit (see the module readmeLogic.md). */
export function CreditLimitManagementPage(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  return <CompanyCreditLimits key={company} company={company} />;
}

function CompanyCreditLimits({ company }: { company: string }): React.ReactElement {
  const { t } = useAppTranslation();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.CUSTOMER_PARAMETERS_EDIT);
  const cache = useQueryClient();
  const parametersKey = ['credit-limit-management', 'parameters', company] as const;
  const customersKey = ['credit-limit-management', 'customers', company] as const;
  const parameters = useQuery({
    queryKey: parametersKey,
    queryFn: ({ signal }) => creditLimitApi.parameters(signal),
  });
  const customers = useQuery({
    queryKey: customersKey,
    queryFn: ({ signal }) => creditLimitApi.customers(signal),
  });

  const label = (name: string, fallback: string) =>
    t(`creditLimitManagement.fields.${name}`, fallback);
  const unavailable = (name: string, text: string) => ({
    name,
    label: t(`creditCollections.parametersFields.${name}`, text),
    type: 'text' as const,
    disabled: true,
  });
  const sections: SetupSectionConfig[] = [
    {
      id: 'collections',
      title: t('creditCollections.tabs.collections', 'Collections'),
      fields: [
        unavailable('collectionLetter', 'Collection letter'),
        unavailable('interestAndFees', 'Interest and fees'),
        unavailable('writeOff', 'Write-off'),
        unavailable('collectionsDefaults', 'Collections defaults'),
      ],
    },
    {
      id: 'credit-holds',
      title: t('creditCollections.tabs.creditHolds', 'Credit holds'),
      fields: [
        unavailable('blockingRules', 'Blocking rules'),
        unavailable('releaseReason', 'Release reason'),
      ],
    },
    {
      id: 'credit-checkpoints',
      title: t('creditCollections.tabs.creditCheckpoints', 'Credit management checkpoint'),
      fields: [unavailable('documentStatus', 'Document status check')],
    },
    {
      id: 'credit-statistics',
      title: t('creditCollections.tabs.creditStatistics', 'Credit management statistics'),
      fields: [unavailable('daysSalesOutstanding', 'Days sales outstanding')],
    },
    {
      id: 'credit-limit',
      title: t('creditLimitManagement.sections.creditLimit', 'Credit limit'),
      fields: [
        {
          name: 'creditMaxCheck',
          label: label('creditMaxCheck', 'Type of credit limit check'),
          type: 'select',
          options: [
            { value: '0', label: t('creditLimitManagement.types.none', 'None') },
            { value: '1', label: t('creditLimitManagement.types.balance', 'Balance') },
            {
              value: '2',
              label: t('creditLimitManagement.types.balanceDelivered', 'Balance + packing slip'),
            },
            { value: '3', label: t('creditLimitManagement.types.balanceAll', 'Balance + all') },
          ],
        },
        {
          name: 'creditLimitCheckSales',
          label: label('creditLimitCheckSales', 'Check credit limit on sales orders'),
          type: 'boolean',
        },
        {
          name: 'creditLimitCheckFreeInvoice',
          label: label('creditLimitCheckFreeInvoice', 'Check credit limit on free text invoices'),
          type: 'boolean',
        },
        {
          name: 'creditError',
          label: label('creditError', 'Refuse posting when the credit limit is exceeded'),
          type: 'boolean',
        },
        {
          name: 'creditLineError',
          label: label('creditLineError', 'Order line over the credit limit'),
          type: 'select',
          options: [
            { value: '0', label: t('creditLimitManagement.lineError.error', 'Error') },
            { value: '1', label: t('creditLimitManagement.lineError.warning', 'Warning') },
          ],
        },
      ],
    },
    {
      id: 'number-sequences',
      title: t('creditCollections.tabs.numberSequences', 'Number sequences'),
      fields: [unavailable('creditAdjustmentSequence', 'Credit limit adjustment number')],
    },
    {
      id: 'shared-number-sequences',
      title: t('creditCollections.tabs.sharedNumberSequences', 'Shared number sequences'),
      fields: [unavailable('creditHoldSequence', 'Credit hold ID')],
    },
  ];
  const columns: ColumnDef<CustomerCredit>[] = [
    {
      field: 'accountNum',
      headerName: t('creditLimitManagement.columns.account', 'Customer'),
      width: 120,
    },
    {
      field: 'name',
      headerName: t('creditLimitManagement.columns.name', 'Name'),
      flex: 1,
      minWidth: 160,
    },
    {
      field: 'creditMax',
      headerName: t('creditLimitManagement.columns.creditMax', 'Credit limit'),
      width: 120,
    },
    {
      field: 'mandatoryCreditLimit',
      headerName: t('creditLimitManagement.columns.mandatory', 'Mandatory'),
      width: 100,
      renderCell: ({ row }) =>
        row.mandatoryCreditLimit ? t('common.yes', 'Yes') : t('common.no', 'No'),
    },
    {
      field: 'balance',
      headerName: t('creditLimitManagement.columns.balance', 'Balance'),
      width: 120,
    },
    {
      field: 'exposure',
      headerName: t('creditLimitManagement.columns.exposure', 'Exposure'),
      width: 120,
    },
    {
      field: 'available',
      headerName: t('creditLimitManagement.columns.available', 'Available credit'),
      width: 140,
      renderCell: ({ row }) =>
        row.available == null ? (
          t('creditLimitManagement.noLimit', 'No limit')
        ) : (
          <Box component="span" sx={{ color: row.available < 0 ? 'error.main' : undefined }}>
            {row.available}
          </Box>
        ),
    },
  ];

  if (parameters.isLoading)
    return (
      <Box sx={{ p: 2 }}>
        <CircularProgress aria-label={t('common.loading', 'Loading')} />
      </Box>
    );
  if (parameters.error || !parameters.data)
    return (
      <Box sx={{ p: 2 }}>
        <Alert severity="error">
          {parameters.error instanceof Error ? parameters.error.message : t('errors.generic')}
        </Alert>
      </Box>
    );
  const p = parameters.data;
  return (
    <Box>
      <SetupPage
        title={t('creditCollections.parameters', 'Credit and collections parameters')}
        viewLabel={t('pages.customerParameters.standardView')}
        optionsLabel={t('customerCommands.options')}
        navigationItems={sections.map((section) => ({ id: section.id, label: section.title }))}
        sections={sections}
        initialValues={{
          creditMaxCheck: String(p.creditMaxCheck),
          creditLimitCheckSales: p.creditLimitCheckSales === 1,
          creditLimitCheckFreeInvoice: p.creditLimitCheckFreeInvoice === 1,
          creditError: p.creditError === 1,
          creditLineError: String(p.creditLineError === 2 ? 0 : p.creditLineError),
        }}
        saveLabel={t('actions.save')}
        savedMessage={t('creditLimitManagement.saved', 'Credit limit settings saved.')}
        yesLabel={t('common.yes', 'Yes')}
        noLabel={t('common.no', 'No')}
        readOnly={!canEdit}
        onSave={async (values) => {
          const input: CreditLimitParameters = {
            creditMaxCheck: Number(values.creditMaxCheck ?? 0),
            creditLimitCheckSales: values.creditLimitCheckSales ? 1 : 0,
            creditLimitCheckFreeInvoice: values.creditLimitCheckFreeInvoice ? 1 : 0,
            creditError: values.creditError ? 1 : 0,
            creditLineError: Number(values.creditLineError ?? 1),
          };
          cache.setQueryData(parametersKey, await creditLimitApi.saveParameters(input));
          await cache.invalidateQueries({ queryKey: customersKey });
        }}
      />
      <Box sx={{ px: 2, pb: 2 }}>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          {t('creditLimitManagement.customers', 'Customer credit')}
        </Typography>
        {customers.error && (
          <Alert severity="error">
            {customers.error instanceof Error ? customers.error.message : t('errors.generic')}
          </Alert>
        )}
        <DataGrid
          rows={customers.data ?? []}
          columns={columns}
          getRowId={(row) => row.accountNum}
          loading={customers.isLoading}
          height={360}
        />
      </Box>
    </Box>
  );
}
