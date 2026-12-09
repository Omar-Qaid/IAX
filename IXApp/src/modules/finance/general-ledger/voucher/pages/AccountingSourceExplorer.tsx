import React from 'react';
import { Alert, Box, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import { ActionPaneButton } from '@shared/components/action-pane/ActionPaneButton';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../routes/generalLedgerRoutePaths';
import { ledgerTransVoucherApi, type LedgerTransVoucherRecord } from '../api/ledgerTransVoucherApi';
import { useScopedRecordSelection } from '@shared/hooks/useScopedRecordSelection';

type Row = LedgerTransVoucherRecord & { id: string };

/**
 * D365 Accounting source explorer: posted ledger lines with the document behind each, for a voucher
 * or a main account, and their total. Read only.
 */
export function AccountingSourceExplorer(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const voucher = searchParams.get('voucher');
  const mainAccount = searchParams.get('mainAccount');
  const reference = searchParams.get('reference');
  const { hasPermission } = useAuth();
  const permitted = hasPermission(PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW);
  const { t, isRtl } = useAppTranslation();
  const query = useQuery({
    queryKey: ['accounting-source-explorer', company, voucher, mainAccount],
    queryFn: ({ signal }) => ledgerTransVoucherApi.load({ voucher, mainAccount }, signal),
    enabled: permitted && Boolean(company),
  });
  const [selected, setSelected] = useScopedRecordSelection(
    JSON.stringify([company, voucher, mainAccount]),
    query.data ?? [],
    (row) => String(row.recId)
  );
  if (!permitted) return <Alert severity="warning">{t('partyBalance.accessDenied')}</Alert>;

  const number = new Intl.NumberFormat(isRtl ? 'ar-SA' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const day = (value?: string | null) => (value ? value.slice(0, 10) : '');
  const columns: ColumnDef<Row>[] = [
    {
      preview: { entity: 'mainAccount' },
      field: 'mainAccountId',
      headerName: t('accountingSourceExplorer.fields.mainAccount'),
      width: 140,
    },
    { field: 'journalNumber', headerName: t('ledgerTransVoucher.journalNumber'), width: 140 },
    {
      field: 'transDate',
      headerName: t('ledgerTransVoucher.date'),
      width: 120,
      valueGetter: ({ row }) => day(row.transDate),
    },
    { field: 'voucher', headerName: t('ledgerTransVoucher.voucher'), width: 160 },
    {
      field: 'documentNumber',
      headerName: t('accountingSourceExplorer.fields.document'),
      width: 180,
    },
    {
      field: 'documentDate',
      headerName: t('accountingSourceExplorer.fields.documentDate'),
      width: 130,
      valueGetter: ({ row }) => day(row.documentDate),
    },
    { field: 'postingType', headerName: t('ledgerTransVoucher.postingType'), width: 170 },
    {
      field: 'description',
      headerName: t('accountingSourceExplorer.fields.accountEntryDescription'),
      width: 200,
    },
    { field: 'ledgerAccount', headerName: t('ledgerTransVoucher.ledgerAccount'), width: 220 },
    {
      field: 'accountName',
      headerName: t('accountingSourceExplorer.fields.mainAccountName'),
      width: 200,
    },
    { field: 'currencyCode', headerName: t('ledgerTransVoucher.currency'), width: 100 },
    {
      field: 'amountCur',
      headerName: t('ledgerTransVoucher.amountCur'),
      width: 170,
      align: 'right',
      renderCell: ({ row }) => number.format(row.amountCur),
    },
    {
      field: 'amountMst',
      headerName: t('accountingSourceExplorer.fields.amount'),
      width: 140,
      align: 'right',
      renderCell: ({ row }) => number.format(row.amountMst),
    },
  ];
  const rows = (query.data ?? []).map((row) => ({ ...row, id: String(row.recId) }));
  const total = rows.reduce((sum, row) => sum + row.amountMst, 0);
  const title = t('accountingSourceExplorer.title');
  const subject = reference || voucher || mainAccount;

  return (
    <SimpleListPage<Row>
      title={title}
      recordTableName="GeneralJournalAccountEntry"
      actionPane={
        <>
          <ActionPaneButton
            label={t('accountingSourceExplorer.actions.voucherTransactions')}
            disabled={!selected}
            onClick={() =>
              navigate(
                `${GENERAL_LEDGER_ROUTE_PATHS.VOUCHER_TRANSACTIONS}?voucher=${encodeURIComponent(selected?.voucher ?? '')}`
              )
            }
          />
          <ActionPaneButton
            label={t('accountingSourceExplorer.actions.viewSourceDocument')}
            disabled
            tooltip={t('common.notAvailableYet')}
          />
        </>
      }
      enterpriseConfig={{
        titleIsView: true,
        readOnly: true,
        contextLabel: subject ? `${title} | ${subject}` : title,
        getAuditRecordId: (row) => row.recId,
      }}
      columns={columns}
      dataSource={{ type: 'controlled', rows, refresh: () => void query.refetch() }}
      loading={query.isFetching}
      error={query.isError ? query.error.message : null}
      onRetry={() => void query.refetch()}
      dataGridProps={{
        showCellBorders: false,
        showColumnBorders: false,
        storageKey: 'general-ledger.accounting-source-explorer',
        selectionMode: 'single',
        selectedIds: selected ? [String(selected.recId)] : [],
        onSelectionChange: (ids) =>
          setSelected(rows.find((row) => row.id === String(ids[0])) ?? null),
      }}
      belowGridContent={
        <Box sx={{ py: 1 }}>
          <Typography sx={{ fontSize: '0.75rem', fontWeight: 600 }}>
            {t('accountingSourceExplorer.totals')}
          </Typography>
          <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
            {t('accountingSourceExplorer.fields.amount')}
          </Typography>
          <Typography sx={{ fontSize: '0.875rem' }}>{number.format(total)}</Typography>
        </Box>
      }
    />
  );
}
