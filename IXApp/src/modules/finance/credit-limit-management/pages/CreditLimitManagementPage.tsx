import React from 'react';
import { Alert, Box, Typography } from '@mui/material';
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
  type CreditManagementSettings,
  type CustomerCredit,
} from '../api/creditLimitApi';
import { errorMessage } from '@core/errors/errorMessage';
import { LoadingState } from '@shared/components/feedback/LoadingState';
import { ErrorState } from '@shared/components/feedback/ErrorState';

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
  const management = useQuery({
    queryKey: ['credit-limit-management', 'credit-management', company] as const,
    queryFn: ({ signal }) => creditLimitApi.creditManagement(signal),
  });
  const customers = useQuery({
    queryKey: customersKey,
    queryFn: ({ signal }) => creditLimitApi.customers(signal),
  });

  const label = (name: string, fallback: string) =>
    t(`creditLimitManagement.fields.${name}`, fallback);
  // D365 Credit and collections parameters, Credit tab. Credit holds, checkpoints, statistics and
  // the advanced credit limit options belong to D365 Credit management, outside basic scope: shown
  // read only with their stored values (the API has no write for them).
  const outOfScope = t(
    'creditLimitManagement.outOfScopeNote',
    'Credit management setting outside the basic credit limit scope: read only.'
  );
  const ro = (
    name: keyof CreditManagementSettings,
    fallback: string,
    type: 'boolean' | 'number' | 'text',
    column?: string,
    group?: string
  ) => ({
    name: `cm_${name}`,
    label: label(name, fallback),
    type,
    disabled: true,
    ...(column ? { column } : {}),
    ...(group ? { group } : {}),
  });
  const statusLabel = (status: number) =>
    t(`creditLimitManagement.documentStatus.${status}`, String(status));
  const sections: SetupSectionConfig[] = [
    {
      tab: 'credit',
      id: 'credit-holds',
      title: t('creditLimitManagement.sections.creditHolds', 'Credit holds'),
      note: outOfScope,
      fields: [
        ro(
          'allowEditSalesOrder',
          'Allow edit of sales orders value after order hold is released',
          'boolean',
          'c1',
          t('creditLimitManagement.groups.creditHolds', 'Credit holds')
        ),
        ro('releaseReasonCancel', 'Reasons for canceled orders', 'text', 'c2'),
        ro(
          'checkPaymTermIncrease',
          'Check credit limit when payment terms are increased',
          'boolean',
          'c3'
        ),
        ro(
          'checkCashDiscIncrease',
          'Check credit limit when a settlement discount is increased',
          'boolean',
          'c3'
        ),
        ro('releaseReasonOrderModified', 'Reason for releasing modified orders', 'text', 'c4'),
        ro(
          'checkCreditLimitWithPostLoadValidation',
          'Check credit limit each time a load is released',
          'boolean',
          'c4'
        ),
        ro(
          'allowBlankCreditLimitExpiryDate',
          'Ignore credit limit expired rule when expiration date is blank',
          'boolean',
          'c5'
        ),
        ro(
          'skipCreditCheckWhenCancelingPackingSlip',
          'Skip the credit limit check when canceling a packing slip',
          'boolean',
          'c5'
        ),
        ro(
          'skipCreditCheckWhenReducingPackingSlip',
          'Skip the credit limit check when reducing a packing slip quantity',
          'boolean',
          'c6'
        ),
        ro(
          'preventQtyPickAndReleaseToWhs',
          'Prevent update picking quantity and release to warehouse',
          'boolean',
          'c7'
        ),
        ro(
          'deleteBlockedLoadLines',
          'Remove blocked load lines',
          'boolean',
          'c8',
          t('creditLimitManagement.groups.transportation', 'Transportation')
        ),
        ro(
          'releaseReasonReady',
          'Reason to release automatically',
          'text',
          'c9',
          t('creditLimitManagement.groups.autoRelease', 'Auto release')
        ),
      ],
    },
    {
      tab: 'credit',
      id: 'checkpoints',
      title: t('creditLimitManagement.sections.checkpoints', 'Credit management checkpoint'),
      note: outOfScope,
      fields: (management.data?.checkpoints ?? []).flatMap((x) => [
        {
          name: `cm_cp_${x.documentStatus}_grace`,
          label: label('graceDays', 'Grace days'),
          type: 'number' as const,
          disabled: true,
          column: `cp${x.documentStatus}`,
          group: statusLabel(x.documentStatus),
        },
        {
          name: `cm_cp_${x.documentStatus}_proforma`,
          label: label('proforma', 'Proforma'),
          type: 'boolean' as const,
          disabled: true,
          column: `cp${x.documentStatus}`,
        },
      ]),
    },
    {
      tab: 'credit',
      id: 'statistics',
      title: t('creditLimitManagement.sections.statistics', 'Credit management statistics'),
      note: outOfScope,
      fields: [
        ro(
          'daySalesOutstanding1',
          'DSO1 (Months)',
          'number',
          's1',
          t('creditLimitManagement.groups.dso', 'Days sales outstanding')
        ),
        ro('daySalesOutstanding2', 'DSO2 (Months)', 'number', 's1'),
        ro(
          'avgBalOneMonth',
          'Average balance 1 (Months)',
          'number',
          's2',
          t('creditLimitManagement.groups.balanceStatistics', 'Balance statistics')
        ),
        ro('avgBalTwoMonths', 'Average balance 2 (Months)', 'number', 's3'),
        ro('avgCreditLimitPercentMonths', 'Average credit limit % (Months)', 'number', 's4'),
        ro('avgExposurePercentMonths', 'Average exposure % (Months)', 'number', 's4'),
      ],
    },
    {
      tab: 'credit',
      id: 'credit-limit',
      title: t('creditLimitManagement.sections.creditLimits', 'Credit limits'),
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
        ro('creditLimitExchRateType', 'Credit limit exchange rate type', 'number'),
        ro('creditLimitAllowManualEditing', 'Allow manual editing of credit limits', 'boolean'),
        ro('credManBypassInventoryReservations', 'Bypass inventory reservations', 'boolean'),
        ro(
          'restrictViewToOriginatingCompany',
          'Restrict view to originating company',
          'boolean',
          undefined,
          t('creditLimitManagement.groups.temporaryLimits', 'Temporary credit limits')
        ),
      ],
    },
  ];
  const navigationItems = [
    ['collections', 'Collections'],
    ['credit', 'Credit', 'Set up options for credit management'],
    ['number-sequences', 'Number sequences'],
    ['shared-number-sequences', 'Shared number sequences'],
  ].map(([id, text, description]) => ({
    id,
    label: t(`creditCollections.tabs.${id}`, text),
    description: description
      ? t(`creditCollections.tabDescriptions.${id}`, description)
      : undefined,
  }));
  const columns: ColumnDef<CustomerCredit>[] = [
    {
      preview: { entity: 'customer' },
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

  if (parameters.isLoading || management.isLoading)
    return <LoadingState />;
  if (parameters.error || !parameters.data)
    return (
      <ErrorState
        message={errorMessage(parameters.error, t('errors.generic'))}
        onRetry={() => void parameters.refetch()}
      />
    );
  const p = parameters.data;
  return (
    <Box>
      <SetupPage
        title={t('creditCollections.parameters', 'Credit and collections parameters')}
        viewLabel={t('pages.customerParameters.standardView')}
        optionsLabel={t('customerCommands.options')}
        navigationItems={navigationItems}
        initialTab="credit"
        emptyTabMessage={t(
          'creditCollections.emptyTab',
          'These settings are outside the basic credit management scope.'
        )}
        sections={sections}
        initialValues={{
          creditMaxCheck: String(p.creditMaxCheck),
          creditLimitCheckSales: p.creditLimitCheckSales === 1,
          creditLimitCheckFreeInvoice: p.creditLimitCheckFreeInvoice === 1,
          creditError: p.creditError === 1,
          creditLineError: String(p.creditLineError === 2 ? 0 : p.creditLineError),
          ...managementValues(management.data),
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
            {errorMessage(customers.error, t('errors.generic'))}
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

/** Stored credit management settings as read-only form values (booleans for NoYes). */
function managementValues(
  m: CreditManagementSettings | undefined
): Record<string, string | number | boolean> {
  if (!m) return {};
  const values: Record<string, string | number | boolean> = {};
  const texts = new Set([
    'releaseReasonCancel',
    'releaseReasonOrderModified',
    'releaseReasonReady',
  ]);
  const numbers = new Set([
    'daySalesOutstanding1',
    'daySalesOutstanding2',
    'avgBalOneMonth',
    'avgBalTwoMonths',
    'avgCreditLimitPercentMonths',
    'avgExposurePercentMonths',
    'creditLimitExchRateType',
  ]);
  for (const [key, value] of Object.entries(m)) {
    if (key === 'checkpoints') continue;
    values[`cm_${key}`] = texts.has(key)
      ? String(value ?? '')
      : numbers.has(key)
        ? Number(value ?? 0)
        : value === 1;
  }
  for (const x of m.checkpoints) {
    values[`cm_cp_${x.documentStatus}_grace`] = x.graceDays;
    values[`cm_cp_${x.documentStatus}_proforma`] = x.proforma === 1;
  }
  return values;
}
