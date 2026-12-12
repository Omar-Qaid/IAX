import React from 'react';
import { Alert, Box, Stack, Tab, Tabs } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { DocumentFieldLabel } from '@shared/components/fields/DocumentFieldLabel';
import { EditableViewField } from '@shared/components/fields/EditableViewField';
import { useScopedRecordSelection } from '@shared/hooks/useScopedRecordSelection';
import { reversedTracingApi, type ReversedTracingRecord } from '../api/ledgerTransVoucherApi';
import { useLedgerTransFormat } from '../components/LedgerTransGeneralTab';

type Row = ReversedTracingRecord & { id: string };
type TracingTab = 'overview' | 'financialDimensions';

/**
 * D365 Reversed tracing (TransactionReversalTrans): the posted lines of the reversed journal and of
 * the journal that reversed it, opened from Voucher transactions or Transactions for <account>.
 * Read only. The footer shows the selected line's name and table, as the D365 form does.
 */
export function ReversedTracing(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  const [searchParams] = useSearchParams();
  const voucher = searchParams.get('voucher') ?? '';
  const transDate = searchParams.get('transDate');
  const { hasPermission } = useAuth();
  const permitted = hasPermission(PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW);
  const { t } = useAppTranslation();
  const tr = t as (key: string, fallback?: string) => string;
  const format = useLedgerTransFormat();
  const [tab, setTab] = React.useState<TracingTab>('overview');
  const query = useQuery({
    queryKey: ['reversed-tracing', company, voucher, transDate],
    queryFn: ({ signal }) => reversedTracingApi.load(voucher, transDate, signal),
    enabled: permitted && Boolean(company) && Boolean(voucher),
  });
  const [selected, setSelected] = useScopedRecordSelection(
    JSON.stringify([company, voucher, transDate]),
    query.data ?? [],
    (row) => String(row.recId)
  );
  if (!permitted) return <Alert severity="warning">{t('partyBalance.accessDenied')}</Alert>;

  const field = (key: string) => t(`reversedTracing.fields.${key}`);
  const columns: ColumnDef<Row>[] = [
    {
      field: 'module',
      headerName: field('module'),
      width: 180,
      valueGetter: ({ row }) => tr(`reversedTracing.modules.${row.module}`, row.module),
    },
    { field: 'journalNumber', headerName: field('journalNumber'), width: 150 },
    { field: 'voucher', headerName: field('voucher'), width: 160 },
    {
      field: 'transDate',
      headerName: field('date'),
      width: 130,
      valueGetter: ({ row }) => row.transDate.slice(0, 10),
    },
    { field: 'number', headerName: field('number'), width: 180 },
    { field: 'text', headerName: field('text'), width: 180 },
    { field: 'currencyCode', headerName: field('currency'), width: 90 },
    {
      field: 'amountCur',
      headerName: field('amountCur'),
      width: 120,
      align: 'right',
      renderCell: ({ row }) => format.money(row.amountCur),
    },
    {
      field: 'amountMst',
      headerName: field('amountMst'),
      width: 120,
      align: 'right',
      renderCell: ({ row }) => format.money(row.amountMst),
    },
  ];
  const rows = (query.data ?? []).map((row) => ({ ...row, id: String(row.recId) }));
  // "Reversed tracing | SAR : -1,751.26": the currency and amount the caller opened it on.
  const contextLabel = voucher ? `${t('reversedTracing.title')} | ${voucher}` : undefined;

  return (
    <SimpleListPage<Row>
      title={t('reversedTracing.title')}
      recordTableName="GeneralJournalAccountEntry"
      enterpriseConfig={{
        titleIsView: true,
        readOnly: true,
        contextLabel,
        getAuditRecordId: (row) => row.recId,
      }}
      columns={columns}
      dataSource={{ type: 'controlled', rows, refresh: () => void query.refetch() }}
      loading={query.isFetching}
      error={
        !voucher ? t('reversedTracing.noVoucher') : query.isError ? query.error.message : null
      }
      onRetry={() => void query.refetch()}
      dataGridProps={{
        hideToolbar: true,
        showCellBorders: false,
        showColumnBorders: false,
        storageKey: 'general-ledger.reversed-tracing',
        selectionMode: 'single',
        selectedIds: selected ? [String(selected.recId)] : [],
        onSelectionChange: (ids) =>
          setSelected(rows.find((row) => row.id === String(ids[0])) ?? null),
      }}
      filterBar={
        <Box sx={{ mx: { xs: 1, sm: 2.5 } }}>
          <Tabs value={tab} onChange={(_, value: TracingTab) => setTab(value)}>
            <Tab value="overview" label={t('reversedTracing.tabs.overview')} />
            <Tab
              value="financialDimensions"
              label={t('reversedTracing.tabs.financialDimensions')}
              disabled
            />
          </Tabs>
        </Box>
      }
      belowGridContent={(row) => (
        <Stack direction="row" sx={{ gap: 3, py: 1 }}>
          {[
            { key: 'name', value: row?.name },
            {
              key: 'table',
              value: row ? tr(`transactionOrigin.tables.${row.table}`, row.table) : '',
            },
          ].map((item) => (
            <Box key={item.key} sx={{ width: 180 }}>
              <DocumentFieldLabel>{field(item.key)}</DocumentFieldLabel>
              <EditableViewField label={field(item.key)} value={item.value} />
            </Box>
          ))}
        </Stack>
      )}
    />
  );
}
