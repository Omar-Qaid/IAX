import React from 'react';
import { Alert, Box, Tab, Tabs } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { transactionOriginApi, type TransactionOriginRecord } from '../api/ledgerTransVoucherApi';

type OriginTab = 'overview' | 'financialDimensions';

/**
 * D365 Transaction origin (LedgerTransBase): the ledger lines of a voucher with the sales tax,
 * customer and vendor transactions that posted them. Read only.
 */
export function TransactionOrigin(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  const [searchParams] = useSearchParams();
  const voucher = searchParams.get('voucher') ?? '';
  const transDate = searchParams.get('transDate');
  const { hasPermission } = useAuth();
  const permitted = hasPermission(PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW);
  const { t, isRtl } = useAppTranslation();
  const tr = t as (key: string, fallback?: string) => string;
  const [tab, setTab] = React.useState<OriginTab>('overview');
  const query = useQuery({
    queryKey: ['transaction-origin', company, voucher, transDate],
    queryFn: ({ signal }) => transactionOriginApi.load(voucher, transDate, signal),
    enabled: permitted && Boolean(company) && Boolean(voucher),
  });
  if (!permitted) return <Alert severity="warning">{t('partyBalance.accessDenied')}</Alert>;

  const number = new Intl.NumberFormat(isRtl ? 'ar-SA' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const money = (value: number) => number.format(value);
  const columns: ColumnDef<TransactionOriginRecord>[] = [
    {
      field: 'accountType',
      headerName: t('transactionOrigin.fields.accountType'),
      width: 190,
      valueGetter: ({ row }) =>
        tr(`transactionOrigin.accountTypes.${row.accountType}`, row.accountType),
    },
    { field: 'voucher', headerName: t('transactionOrigin.fields.voucher'), width: 160 },
    {
      field: 'transDate',
      headerName: t('transactionOrigin.fields.date'),
      width: 140,
      valueGetter: ({ row }) => row.transDate.slice(0, 10),
    },
    { field: 'account', headerName: t('transactionOrigin.fields.account'), width: 200 },
    { field: 'name', headerName: t('transactionOrigin.fields.name'), width: 200 },
    { field: 'description', headerName: t('transactionOrigin.fields.description'), width: 140 },
    { field: 'currencyCode', headerName: t('transactionOrigin.fields.currency'), width: 90 },
    {
      field: 'amountCur',
      headerName: t('transactionOrigin.fields.amountCur'),
      width: 140,
      align: 'right',
      renderCell: ({ row }) => money(row.amountCur),
    },
    {
      field: 'amountMst',
      headerName: t('transactionOrigin.fields.amountMst'),
      width: 120,
      align: 'right',
      renderCell: ({ row }) => money(row.amountMst),
    },
    {
      field: 'amountReporting',
      headerName: t('transactionOrigin.fields.amountReporting'),
      width: 130,
      align: 'right',
      renderCell: ({ row }) => money(row.amountReporting),
    },
    {
      field: 'table',
      headerName: t('transactionOrigin.fields.table'),
      width: 220,
      valueGetter: ({ row }) => tr(`transactionOrigin.tables.${row.table}`, row.table),
    },
  ];
  // "HBMC-274818 : 2/19/2026": the voucher and the date it posted on.
  const contextLabel = transDate ? `${voucher} : ${transDate}` : voucher;

  return (
    <SimpleListPage<TransactionOriginRecord>
      title={t('transactionOrigin.title')}
      recordTableName="GeneralJournalAccountEntry"
      enterpriseConfig={{ readOnly: true, contextLabel }}
      columns={columns}
      dataSource={{
        type: 'controlled',
        rows: query.data ?? [],
        refresh: () => void query.refetch(),
      }}
      loading={query.isFetching}
      error={
        !voucher ? t('transactionOrigin.noVoucher') : query.isError ? query.error.message : null
      }
      onRetry={() => void query.refetch()}
      dataGridProps={{ storageKey: 'general-ledger.transaction-origin', selectionMode: 'single' }}
      filterBar={
        <Box sx={{ mx: { xs: 1, sm: 2.5 } }}>
          <Tabs value={tab} onChange={(_, value: OriginTab) => setTab(value)}>
            <Tab value="overview" label={t('transactionOrigin.tabs.overview')} />
            <Tab
              value="financialDimensions"
              label={t('transactionOrigin.tabs.financialDimensions')}
              disabled
            />
          </Tabs>
        </Box>
      }
    />
  );
}
