import React from 'react';
import CheckIcon from '@mui/icons-material/Check';
import { Alert, Box, Button, Stack, Tab, Tabs, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ACCOUNTS_RECEIVABLE_ROUTE_PATHS } from '../../../accounts-receivable/routes/accountsReceivableRoutePaths';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import { ActionPaneButton } from '@shared/components/action-pane/ActionPaneButton';
import { ActionPaneMenu } from '@shared/components/action-pane/ActionPaneMenu';
import { ListInfoValue } from '@patterns/simple-list/ListInfoValue';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../routes/generalLedgerRoutePaths';
import { TAX_ROUTE_PATHS } from '../../../tax/routes/taxRoutePaths';
import { ledgerTransVoucherApi, type LedgerTransVoucherRecord } from '../api/ledgerTransVoucherApi';
import { ReverseVoucherFlyout } from '../components/ReverseVoucherFlyout';
import { useScopedRecordSelection } from '@shared/hooks/useScopedRecordSelection';

type Row = LedgerTransVoucherRecord & { id: string };
type VoucherTab = 'overview' | 'general';

/** One labelled value of the voucher's General tab and its related information. */
function VoucherField({
  label,
  value,
  empty,
}: {
  label: string;
  value?: string | null;
  empty: string;
}): React.ReactElement {
  return (
    <Box>
      <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>{label}</Typography>
      <ListInfoValue value={value} empty={empty} />
    </Box>
  );
}

export function LedgerTransVoucher(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const voucher = searchParams.get('voucher');
  const reference = searchParams.get('reference');
  const { hasPermission } = useAuth();
  const permitted = hasPermission(PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW);
  const { t, isRtl } = useAppTranslation();
  const [tab, setTab] = React.useState<VoucherTab>('overview');
  const [notice, setNotice] = React.useState('');
  const query = useQuery({
    queryKey: ['ledger-trans-voucher', company, voucher],
    queryFn: ({ signal }) => ledgerTransVoucherApi.load({ voucher }, signal),
    enabled: permitted && Boolean(company),
  });
  const [selected, setSelected] = useScopedRecordSelection(
    JSON.stringify([company, voucher]),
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
    { field: 'ledgerAccount', headerName: t('ledgerTransVoucher.ledgerAccount'), width: 300 },
    { field: 'accountName', headerName: t('ledgerTransVoucher.accountName'), width: 260 },
    { field: 'description', headerName: t('ledgerTransVoucher.description'), width: 260 },
    { field: 'currencyCode', headerName: t('ledgerTransVoucher.currency'), width: 100 },
    {
      field: 'amountCur',
      headerName: t('ledgerTransVoucher.amountCur'),
      width: 185,
      align: 'right',
      renderCell: ({ row }) => number.format(row.amountCur),
    },
    {
      field: 'amountMst',
      headerName: t('ledgerTransVoucher.amountMst'),
      width: 185,
      align: 'right',
      renderCell: ({ row }) => number.format(row.amountMst),
    },
    { field: 'postingType', headerName: t('ledgerTransVoucher.postingType'), width: 170 },
  ];

  const unavailable = (id: string) => (
    <ActionPaneButton
      key={id}
      label={t(`ledgerTransVoucher.actions.${id}`)}
      disabled
      tooltip={t('common.notAvailableYet')}
    />
  );
  const menu = (id: string, items: string[]) => (
    <ActionPaneMenu
      key={id}
      label={t(`ledgerTransVoucher.actions.${id}`)}
      actions={items.map((item) => ({
        id: item,
        label: t(`ledgerTransVoucher.actions.${item}`),
        disabled: true,
      }))}
    />
  );
  const actionPane = (
    <>
      {unavailable('viewSubledgerJournal')}
      <ActionPaneButton
        label={t('ledgerTransVoucher.actions.transactionOrigin')}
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
        label={t('ledgerTransVoucher.actions.transactions')}
        disabled={!selected}
        onClick={() =>
          navigate(
            `${ACCOUNTS_RECEIVABLE_ROUTE_PATHS.CUST_INVOICE_JOURNAL}?voucher=${encodeURIComponent(selected?.voucher ?? '')}`
          )
        }
      />
      <ActionPaneButton
        label={t('ledgerTransVoucher.actions.auditTrail')}
        disabled={!selected}
        onClick={() =>
          navigate(
            GENERAL_LEDGER_ROUTE_PATHS.auditTrail(
              selected?.voucher ?? '',
              selected?.transDate,
              reference
            )
          )
        }
      />
      {menu('editVoucher', ['editZakatTransactions', 'editDimensions'])}
      <ActionPaneButton
        label={t('ledgerTransVoucher.actions.postedSalesTax')}
        disabled={!selected}
        onClick={() =>
          navigate(
            TAX_ROUTE_PATHS.postedSalesTax(selected?.voucher ?? '', selected?.transDate, reference)
          )
        }
      />
      <ActionPaneButton
        label={t('ledgerTransVoucher.actions.originalDocument')}
        disabled={!selected}
        onClick={() =>
          navigate(GENERAL_LEDGER_ROUTE_PATHS.originalDocument(selected?.voucher ?? ''))
        }
      />
      <ActionPaneButton
        label={t('ledgerTransVoucher.actions.accountingSourceExplorer')}
        disabled={!selected}
        onClick={() =>
          navigate(
            GENERAL_LEDGER_ROUTE_PATHS.accountingSourceExplorer(
              { voucher: selected?.voucher },
              reference
            )
          )
        }
      />
      <ReverseVoucherFlyout
        key={`${company}:${selected?.voucher}:${selected?.transDate}`}
        voucher={selected}
        canReverse={hasPermission(PERMISSIONS.LEDGER_JOURNAL_EDIT)}
        onReversed={(journalNum) => setNotice(journalNum)}
      />
      {unavailable('reversedTracing')}
      {unavailable('relatedVouchers')}
      {unavailable('allRelatedVouchers')}
      {unavailable('viewReversalFailures')}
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
  // "Voucher transactions | INV-26-00006334 : C-0000002": the record the voucher came from,
  // falling back to the voucher itself when the caller names no record.
  const subject = reference || voucher;
  const contextLabel = subject
    ? `${t('ledgerTransVoucher.title')} | ${subject}`
    : t('ledgerTransVoucher.title');

  return (
    <SimpleListPage<Row>
      title={t('ledgerTransVoucher.title')}
      recordTableName="GeneralJournalAccountEntry"
      actionPane={actionPane}
      enterpriseConfig={{
        titleIsView: true,
        readOnly: true,
        contextLabel,
        getAuditRecordId: (row) => row.recId,
        relatedInformation: {
          sections: (row) => [
            {
              id: 'voucher',
              label: t('ledgerTransVoucher.title'),
              content: (
                <Stack sx={{ gap: 0.5 }}>
                  <VoucherField
                    label={t('ledgerTransVoucher.journalNumber')}
                    value={row?.journalNumber}
                    empty={empty}
                  />
                  <VoucherField
                    label={t('ledgerTransVoucher.voucher')}
                    value={row?.voucher}
                    empty={empty}
                  />
                  <VoucherField
                    label={t('ledgerTransVoucher.ledgerAccount')}
                    value={row?.ledgerAccount}
                    empty={empty}
                  />
                </Stack>
              ),
            },
          ],
        },
      }}
      columns={columns}
      dataSource={{
        type: 'controlled',
        rows,
        refresh: () => void query.refetch(),
      }}
      loading={query.isFetching}
      error={query.isError ? query.error.message : null}
      onRetry={() => void query.refetch()}
      dataGridProps={{
        hideToolbar: true,
        showCellBorders: false,
        showColumnBorders: false,
        storageKey: 'general-ledger.ledger-trans-voucher',
        selectionMode: 'single',
        selectedIds: selected ? [String(selected.recId)] : [],
        onSelectionChange: (ids) =>
          setSelected(rows.find((row) => row.id === String(ids[0])) ?? null),
      }}
      filterBar={
        <Box sx={{ mx: { xs: 1, sm: 2.5 } }}>
          {notice && (
            <Alert severity="success" onClose={() => setNotice('')} sx={{ mb: 1 }}>
              {t('ledgerTransVoucher.reverse.done', {
                defaultValue: 'The voucher was reversed by journal {{journal}}.',
                journal: notice,
              })}
            </Alert>
          )}
          <Tabs value={tab} onChange={(_, value: VoucherTab) => setTab(value)}>
            <Tab value="overview" label={t('ledgerTransVoucher.overview')} />
            <Tab value="general" label={t('ledgerTransVoucher.general')} />
          </Tabs>
          <Stack direction="row" sx={{ gap: 1.5, mt: 0.5 }}>
            {['editZakatTransactions', 'view'].map((command) => (
              // A disabled button fires no pointer events, so the hover text lives on the wrapper.
              <Box
                key={command}
                component="span"
                sx={{ display: 'inline-flex' }}
                title={t('common.notAvailableYet')}
              >
                <Button size="small" disabled sx={{ textTransform: 'none', minWidth: 0, px: 0.5 }}>
                  {t(`ledgerTransVoucher.actions.${command}`)}
                </Button>
              </Box>
            ))}
          </Stack>
        </Box>
      }
      detailContent={
        tab === 'general'
          ? (row) => (
              <Stack sx={{ gap: 0.75, p: 2 }}>
                {detailFields.map((field) => (
                  <VoucherField
                    key={field.label}
                    label={field.label}
                    value={row ? field.value(row) : ''}
                    empty={empty}
                  />
                ))}
              </Stack>
            )
          : undefined
      }
    />
  );
}
