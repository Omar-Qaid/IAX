import React from 'react';
import CheckIcon from '@mui/icons-material/Check';
import { Alert, Box, Stack, Tab, Tabs, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import { ListInfoValue } from '@patterns/simple-list/ListInfoValue';
import { ActionPaneButton } from '@shared/components/action-pane/ActionPaneButton';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { TAX_ROUTE_PATHS } from '../../../tax/routes/taxRoutePaths';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../routes/generalLedgerRoutePaths';
import { ledgerTransVoucherApi, type LedgerTransVoucherRecord } from '../api/ledgerTransVoucherApi';
import { useScopedRecordSelection } from '@shared/hooks/useScopedRecordSelection';

type Row = LedgerTransVoucherRecord & { id: string };
type AccountTab = 'overview' | 'general';

/**
 * D365 LedgerTransAccount ("Transactions for <main account>"): the posted general ledger lines of
 * one main account, opened from the chart of accounts. Read only.
 */
export function LedgerTransAccount(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const mainAccount = searchParams.get('mainAccount');
  const fromDate = searchParams.get('fromDate');
  const toDate = searchParams.get('toDate');
  const { hasPermission } = useAuth();
  const permitted = hasPermission(PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW);
  const { t, isRtl } = useAppTranslation();
  const [tab, setTab] = React.useState<AccountTab>('overview');
  const query = useQuery({
    queryKey: ['ledger-trans-account', company, mainAccount, fromDate, toDate],
    queryFn: ({ signal }) => ledgerTransVoucherApi.load({ mainAccount, fromDate, toDate }, signal),
    enabled: permitted && Boolean(company) && Boolean(mainAccount),
  });
  const [selected, setSelected] = useScopedRecordSelection(
    JSON.stringify([company, mainAccount, fromDate, toDate]),
    query.data ?? [],
    (row) => String(row.recId)
  );
  if (!permitted) return <Alert severity="warning">{t('partyBalance.accessDenied')}</Alert>;

  const number = new Intl.NumberFormat(isRtl ? 'ar-SA' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const columns: ColumnDef<Row>[] = [
    { field: 'journalNumber', headerName: t('ledgerTransVoucher.journalNumber'), width: 150 },
    { field: 'voucher', headerName: t('ledgerTransVoucher.voucher'), width: 180 },
    {
      field: 'transDate',
      headerName: t('ledgerTransVoucher.date'),
      width: 120,
      valueGetter: ({ row }) => row.transDate.slice(0, 10),
    },
    {
      field: 'yearClosed',
      headerName: t('ledgerTransVoucher.yearClosed'),
      width: 110,
      align: 'center',
      renderCell: ({ row }) => (row.yearClosed ? <CheckIcon sx={{ fontSize: 16 }} /> : null),
    },
    { field: 'ledgerAccount', headerName: t('ledgerTransVoucher.ledgerAccount'), width: 220 },
    { field: 'accountName', headerName: t('ledgerTransVoucher.accountName'), width: 200 },
    { field: 'description', headerName: t('ledgerTransVoucher.description'), width: 220 },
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
      headerName: t('ledgerTransVoucher.amountMst'),
      width: 170,
      align: 'right',
      renderCell: ({ row }) => number.format(row.amountMst),
    },
    { field: 'postingType', headerName: t('ledgerTransVoucher.postingType'), width: 160 },
  ];

  const action = (id: string) => t(`ledgerTransVoucher.actions.${id}`);
  const unavailable = (id: string) => (
    <ActionPaneButton key={id} label={action(id)} disabled tooltip={t('common.notAvailableYet')} />
  );
  const actionPane = (
    <>
      <ActionPaneButton
        label={action('voucher')}
        disabled={!selected}
        onClick={() =>
          navigate(
            `${GENERAL_LEDGER_ROUTE_PATHS.VOUCHER_TRANSACTIONS}?voucher=${encodeURIComponent(selected?.voucher ?? '')}`
          )
        }
      />
      {unavailable('viewSubledgerJournal')}
      <ActionPaneButton
        label={action('transactionOrigin')}
        disabled={!selected}
        onClick={() =>
          navigate(
            GENERAL_LEDGER_ROUTE_PATHS.transactionOrigin(
              selected?.voucher ?? '',
              selected?.transDate
            )
          )
        }
      />
      <ActionPaneButton
        label={action('auditTrail')}
        disabled={!selected}
        onClick={() =>
          navigate(
            GENERAL_LEDGER_ROUTE_PATHS.auditTrail(selected?.voucher ?? '', selected?.transDate)
          )
        }
      />
      <ActionPaneButton
        label={action('postedSalesTax')}
        disabled={!selected}
        onClick={() =>
          navigate(TAX_ROUTE_PATHS.postedSalesTax(selected?.voucher ?? '', selected?.transDate))
        }
      />
      <ActionPaneButton
        label={action('originalDocument')}
        disabled={!selected}
        onClick={() =>
          navigate(GENERAL_LEDGER_ROUTE_PATHS.originalDocument(selected?.voucher ?? ''))
        }
      />
      {unavailable('reverseTransaction')}
      {unavailable('reversedTracing')}
    </>
  );

  const empty = t('ledgerTransVoucher.noRecordSelected');
  const detailFields: { label: string; value: (row: Row) => string }[] = [
    { label: t('ledgerTransVoucher.journalNumber'), value: (row) => row.journalNumber },
    { label: t('ledgerTransVoucher.voucher'), value: (row) => row.voucher },
    { label: t('ledgerTransVoucher.date'), value: (row) => row.transDate.slice(0, 10) },
    { label: t('ledgerTransVoucher.ledgerAccount'), value: (row) => row.ledgerAccount },
    { label: t('ledgerTransVoucher.accountName'), value: (row) => row.accountName },
    { label: t('ledgerTransVoucher.description'), value: (row) => row.description },
    { label: t('ledgerTransVoucher.currency'), value: (row) => row.currencyCode },
    { label: t('ledgerTransVoucher.amountCur'), value: (row) => number.format(row.amountCur) },
    { label: t('ledgerTransVoucher.amountMst'), value: (row) => number.format(row.amountMst) },
    { label: t('ledgerTransVoucher.postingType'), value: (row) => row.postingType },
  ];
  const rows = (query.data ?? []).map((row) => ({ ...row, id: String(row.recId) }));
  const title = t('ledgerTransAccount.title', { account: mainAccount ?? '' });

  return (
    <SimpleListPage<Row>
      title={title}
      recordTableName="GeneralJournalAccountEntry"
      actionPane={actionPane}
      enterpriseConfig={{
        titleIsView: true,
        readOnly: true,
        contextLabel: title,
        getAuditRecordId: (row) => row.recId,
      }}
      columns={columns}
      dataSource={{ type: 'controlled', rows, refresh: () => void query.refetch() }}
      loading={query.isFetching}
      error={
        !mainAccount
          ? t('ledgerTransAccount.noAccount')
          : query.isError
            ? query.error.message
            : null
      }
      onRetry={() => void query.refetch()}
      dataGridProps={{
        hideToolbar: true,
        showCellBorders: false,
        showColumnBorders: false,
        storageKey: 'general-ledger.ledger-trans-account',
        selectionMode: 'single',
        selectedIds: selected ? [String(selected.recId)] : [],
        onSelectionChange: (ids) =>
          setSelected(rows.find((row) => row.id === String(ids[0])) ?? null),
      }}
      filterBar={
        <Box sx={{ mx: { xs: 1, sm: 2.5 }, mt: 4 }}>
          <Tabs value={tab} onChange={(_, value: AccountTab) => setTab(value)}>
            <Tab value="overview" label={t('ledgerTransVoucher.overview')} />
            <Tab value="general" label={t('ledgerTransVoucher.general')} />
          </Tabs>
        </Box>
      }
      detailContent={
        tab === 'general'
          ? (row) => (
              <Stack sx={{ gap: 0.75, p: 2 }}>
                {detailFields.map((field) => (
                  <Box key={field.label}>
                    <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>
                      {field.label}
                    </Typography>
                    <ListInfoValue value={row ? field.value(row) : ''} empty={empty} />
                  </Box>
                ))}
              </Stack>
            )
          : undefined
      }
    />
  );
}
