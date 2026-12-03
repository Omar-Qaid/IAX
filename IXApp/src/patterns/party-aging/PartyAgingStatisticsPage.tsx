import React from 'react';
import { Box, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import { ActionPaneButton } from '@shared/components/action-pane/ActionPaneButton';
import type { ColumnDef } from '@shared/components/data-grid/types';
import type {
  PartyAging,
  PartyAgingCriteria,
  PartyAgingPeriod,
} from '@shared/components/party-aging';

type Row = PartyAgingPeriod & { id: string };

export interface PartyAgingStatisticsPageProps {
  aging: PartyAging | undefined;
  loading: boolean;
  error?: string | null;
  refresh: () => void;
  criteria: PartyAgingCriteria;
  onCriteriaChange: (criteria: PartyAgingCriteria) => void;
  /** Opens the account's transactions; the button is disabled when omitted. */
  onTransactions?: () => void;
}

/**
 * Shared read-only layout of D365 CustVendAgingStatistics: the open balance of one account split
 * into aging periods, with open invoices, open payments and the balance of each period. Feature
 * pages own the query, permissions and navigation.
 */
export function PartyAgingStatisticsPage({
  aging,
  loading,
  error,
  refresh,
  criteria,
  onCriteriaChange,
  onTransactions,
}: PartyAgingStatisticsPageProps): React.ReactElement {
  const { t, isRtl } = useAppTranslation();
  const money = new Intl.NumberFormat(isRtl ? 'ar-SA' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const day = (value: string | null | undefined) => (value ? value.slice(0, 10) : '');
  const periodLabel = (period: string) =>
    period === 'Current' || period === 'Total' ? t(`partyAging.periods.${period}`) : period;
  const amount = (field: 'openInvoices' | 'openPayments' | 'balance'): ColumnDef<Row> => ({
    field,
    headerName: t(`partyAging.columns.${field}`),
    width: 150,
    align: 'right',
    renderCell: ({ row }) => money.format(row[field]),
  });

  const columns: ColumnDef<Row>[] = [
    {
      field: 'period',
      headerName: t('partyAging.columns.period'),
      width: 120,
      valueGetter: ({ row }) => periodLabel(row.period),
    },
    {
      field: 'startDate',
      headerName: t('partyAging.columns.startDate'),
      width: 130,
      valueGetter: ({ row }) => day(row.startDate),
    },
    {
      field: 'endDate',
      headerName: t('partyAging.columns.endDate'),
      width: 130,
      valueGetter: ({ row }) => day(row.endDate),
    },
    amount('openInvoices'),
    amount('openPayments'),
    amount('balance'),
  ];
  const rows: Row[] = aging
    ? [...aging.periods, aging.total].map((row) => ({ ...row, id: row.period }))
    : [];
  const subject = aging ? `${aging.accountNum} : ${aging.name}` : '';
  const title = t('partyAging.title');

  return (
    <SimpleListPage<Row>
      title={title}
      enterpriseConfig={{
        readOnly: true,
        contextLabel: subject ? `${title} | ${subject}` : title,
      }}
      actionPane={
        <>
          <ActionPaneButton
            label={t('partyAging.actions.print')}
            disabled
            tooltip={t('common.notAvailableYet')}
          />
          <ActionPaneButton
            label={t('partyAging.actions.transactions')}
            disabled={!onTransactions}
            onClick={onTransactions}
          />
        </>
      }
      columns={columns}
      dataSource={{ type: 'controlled', rows, refresh }}
      loading={loading}
      error={error}
      onRetry={refresh}
      dataGridProps={{ storageKey: 'party-aging.periods', selectionMode: 'single' }}
      filterBar={
        <Box sx={{ mx: { xs: 1, sm: 2.5 } }}>
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <TextField
              select
              size="small"
              label={t('partyAging.agingPeriodDefinition')}
              value="Standard"
              sx={{ minWidth: 220 }}
            >
              <MenuItem value="Standard">{t('partyAging.definitions.Standard')}</MenuItem>
            </TextField>
            <TextField
              select
              size="small"
              label={t('partyAging.criteria')}
              value={criteria}
              onChange={(event) => onCriteriaChange(event.target.value as PartyAgingCriteria)}
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="TransactionDate">
                {t('partyAging.criteriaOptions.TransactionDate')}
              </MenuItem>
              <MenuItem value="DueDate">{t('partyAging.criteriaOptions.DueDate')}</MenuItem>
            </TextField>
          </Stack>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mt: 1.5 }}>
            {t('partyAging.balance')}
          </Typography>
        </Box>
      }
    />
  );
}
