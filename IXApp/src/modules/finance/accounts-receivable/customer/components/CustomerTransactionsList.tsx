import React from 'react';
import { Box, Checkbox, FormControlLabel, MenuItem, Stack, TextField } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { ACCOUNTS_RECEIVABLE_ROUTE_PATHS } from '../../routes/accountsReceivableRoutePaths';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../../general-ledger/routes/generalLedgerRoutePaths';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import { ActionPaneButton } from '@shared/components/action-pane/ActionPaneButton';
import { ActionPaneMenu } from '@shared/components/action-pane/ActionPaneMenu';
import type { ColumnDef } from '@shared/components/data-grid/types';
import type { CustomerTransaction } from '../api/customerTransactionsApi';

export type CustomerTransactionRow = CustomerTransaction & { id: string };
type ShowFilter = 'all' | 'open';
type Translate = (key: string, fallback?: string) => string;

const today = () => new Date().toISOString().slice(0, 10);
const money = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const amountColumn = (
  field: 'amountCur' | 'balanceCur' | 'amountMst' | 'balanceMst',
  headerName: string,
  width: number
): ColumnDef<CustomerTransactionRow> => ({
  field,
  headerName,
  width,
  align: 'right',
  headerAlign: 'right',
  renderCell: ({ row }) => money.format(row[field]),
});

/** The voucher of a row posted in the company the user works in; other legal entities have no link here. */
const voucherHref = (row: CustomerTransactionRow, company: string, accountNum: string) =>
  row.voucher && (!row.dataAreaId || row.dataAreaId.toLowerCase() === company.toLowerCase())
    ? `${GENERAL_LEDGER_ROUTE_PATHS.VOUCHER_TRANSACTIONS}?voucher=${encodeURIComponent(
        row.voucher
      )}&reference=${encodeURIComponent(
        row.invoice
          ? `${row.invoice} : ${row.accountNum ?? accountNum}`
          : (row.accountNum ?? accountNum)
      )}`
    : undefined;

const buildColumns = (
  t: Translate,
  global: boolean,
  company: string,
  accountNum: string
): ColumnDef<CustomerTransactionRow>[] => [
  {
    field: 'voucher',
    headerName: 'customerInquiry.voucher',
    width: 165,
    getDetailHref: (row) => voucherHref(row, company, accountNum),
  },
  ...(global
    ? ([
        { field: 'accountNum', headerName: 'customerInquiry.customerAccount', width: 130 },
        {
          field: 'dataAreaId',
          headerName: 'customerInquiry.legalEntity',
          width: 100,
          valueGetter: ({ row }) => row.dataAreaId?.toLowerCase(),
        },
      ] satisfies ColumnDef<CustomerTransactionRow>[])
    : []),
  {
    field: 'transactionType',
    headerName: 'customerInquiry.transactionType',
    width: 140,
    valueGetter: ({ row }) =>
      t(`customerInquiry.transTypes.${row.transactionType}`, row.transactionType),
  },
  {
    field: 'transDate',
    headerName: 'customerInquiry.date',
    width: 110,
    valueGetter: ({ row }) => row.transDate.slice(0, 10),
  },
  { field: 'invoice', headerName: 'customerInquiry.invoice', width: 130 },
  { field: 'description', headerName: 'customerInquiry.description', width: 220 },
  amountColumn('amountCur', 'customerInquiry.amountCur', 190),
  amountColumn('balanceCur', 'customerInquiry.balance', 110),
  {
    preview: { entity: 'currency' },
    field: 'currencyCode',
    headerName: 'customerInquiry.currency',
    width: 90,
  },
  amountColumn('amountMst', 'customerInquiry.amount', 150),
  amountColumn('balanceMst', 'customerInquiry.balance', 110),
  { field: 'department', headerName: 'customerInquiry.department', width: 110 },
  { field: 'costCenter', headerName: 'customerInquiry.costCenter', width: 110 },
];

export interface CustomerTransactionsListProps {
  accountNum: string;
  /** Adds the Customer account and Legal entity columns of the global transactions form. */
  global?: boolean;
  transactions: CustomerTransaction[] | undefined;
  loading: boolean;
  error?: string | null;
  refresh: () => void;
  storageKey: string;
  /** Business filters placed before Show, such as the legal entity selector. */
  leadingFilters?: React.ReactNode;
}

/**
 * The CustTrans inquiry of D365 (Customer > Transactions), shared by the single-company
 * Transactions page and Global transactions. Read-only: posted transactions are never edited.
 */
export function CustomerTransactionsList({
  accountNum,
  global = false,
  transactions,
  loading,
  error,
  refresh,
  storageKey,
  leadingFilters,
}: CustomerTransactionsListProps): React.ReactElement {
  const navigate = useNavigate();
  const { t } = useAppTranslation();
  const tr = t as Translate;
  const company = useCompanyStore((state) => state.currentCompany);
  const [show, setShow] = React.useState<ShowFilter>('all');
  const [asOfDate, setAsOfDate] = React.useState(today);
  const [hideRevaluations, setHideRevaluations] = React.useState(false);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const columns = React.useMemo(
    () => buildColumns(tr, global, company, accountNum),
    [tr, global, company, accountNum]
  );
  const rows = React.useMemo(
    () =>
      (transactions ?? [])
        .filter((row) => {
          const open = row.balanceCur !== 0 || row.balanceMst !== 0;
          return (
            (show === 'all' || (open && (!asOfDate || row.transDate.slice(0, 10) <= asOfDate))) &&
            (!hideRevaluations || row.transactionType !== 'ExchAdjustment')
          );
        })
        .map((row) => ({
          ...row,
          id: row.dataAreaId ? `${row.dataAreaId}:${row.recId}` : String(row.recId),
        })),
    [transactions, show, asOfDate, hideRevaluations]
  );
  const selected = rows.find((row) => row.id === selectedId) ?? null;
  const title = t('customerInquiry.customerTransactions');
  const action = (id: string) => t(`customerInquiry.actions.${id}`);
  /** A reference command of the D365 form that this build does not implement yet. */
  const reference = (id: string) => (
    <ActionPaneButton key={id} label={action(id)} disabled tooltip={t('common.notAvailableYet')} />
  );
  const referenceMenu = (id: string, items: string[]) => (
    <ActionPaneMenu
      key={id}
      label={action(id)}
      actions={items.map((item) => ({ id: item, label: action(item), disabled: true }))}
    />
  );
  const selectedVoucherHref = selected ? voucherHref(selected, company, accountNum) : undefined;
  const actionPane = (
    <>
      {reference('edit')}
      <ActionPaneButton
        label={action('voucher')}
        disabled={!selectedVoucherHref}
        onClick={() => selectedVoucherHref && navigate(selectedVoucherHref)}
      />
      {reference('viewSettlements')}
      {referenceMenu('settlement', ['settleOpenTransactions', 'markPaymentForSettlement'])}
      {reference('originalDocument')}
      <ActionPaneButton
        label={action('openDetails')}
        disabled={!accountNum}
        onClick={() =>
          navigate(ACCOUNTS_RECEIVABLE_ROUTE_PATHS.customerOpenTransactions(accountNum))
        }
      />
      {referenceMenu('collections', [
        'collectionsCustomerPool',
        'interestNote',
        'collectionLetter',
      ])}
      {reference('billOfExchange')}
      {referenceMenu('reverse', ['reverseTransaction', 'reversalTrace'])}
      {reference('cashFlowForecasts')}
    </>
  );

  return (
    <SimpleListPage<CustomerTransactionRow>
      title={title}
      actionPane={actionPane}
      columns={columns}
      recordTableName="CustTrans"
      enterpriseConfig={{
        readOnly: true,
        contextLabel: `${title} | ${accountNum}`,
        searchFields: [
          { field: 'voucher', label: t('customerInquiry.voucher') },
          { field: 'invoice', label: t('customerInquiry.invoice') },
          { field: 'description', label: t('customerInquiry.description') },
        ],
        getAuditRecordId: (row) => row.recId,
      }}
      dataSource={{ type: 'controlled', rows, refresh }}
      loading={loading}
      error={error}
      onRetry={refresh}
      dataGridProps={{
        storageKey,
        selectionMode: 'single',
        selectedIds: selected ? [selected.id] : [],
        onSelectionChange: (ids) => setSelectedId(ids[0] === undefined ? null : String(ids[0])),
      }}
      filterBar={
        <Box sx={{ mx: { xs: 1, sm: 2.5 } }}>
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            {leadingFilters}
            <TextField
              select
              size="small"
              label={t('customerInquiry.show')}
              value={show}
              onChange={(event) => setShow(event.target.value as ShowFilter)}
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="all">{t('common.all')}</MenuItem>
              <MenuItem value="open">{t('common.open')}</MenuItem>
            </TextField>
            <TextField
              type="date"
              size="small"
              label={t('customerInquiry.date')}
              value={asOfDate}
              disabled={show !== 'open'}
              onChange={(event) => setAsOfDate(event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <FormControlLabel
              label={t('customerInquiry.hideCurrencyRevaluations')}
              control={
                <Checkbox
                  checked={hideRevaluations}
                  onChange={(event) => setHideRevaluations(event.target.checked)}
                />
              }
            />
          </Stack>
        </Box>
      }
    />
  );
}
