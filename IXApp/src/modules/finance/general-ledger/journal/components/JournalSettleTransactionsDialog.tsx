import React from 'react';
import { Alert, Box, Button, Checkbox, Stack, Tab, Tabs, Typography } from '@mui/material';
import { AppActionDrawer } from '@shared/components/dialogs/AppActionDrawer';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { LoadingState } from '@shared/components/feedback/LoadingState';
import {
  ReadOnlyFieldGroups,
  type ReadOnlyFieldColumn,
} from '@shared/components/fields/ReadOnlyFieldGroups';
import { EditableViewField } from '@shared/components/fields/EditableViewField';
import type { JournalOpenInvoice } from '../api/journalPartyApi';

const SETTLE_TABS = [
  'Overview',
  'General',
  'Payment',
  'Settlement',
  'Cash discount',
  'Financial dimensions',
  'Withholding tax',
] as const;
type SettleTab = (typeof SETTLE_TABS)[number];
/** Tabs whose D365 content this journal does not hold: shown, but not selectable. */
const UNSUPPORTED_TABS: SettleTab[] = ['Financial dimensions', 'Withholding tax'];

type Row = JournalOpenInvoice & { id: string };

const plainDate = (value?: string) =>
  value && !value.startsWith('0001-') ? value.slice(0, 10) : '';

export interface JournalSettleTransactionsDialogProps {
  open: boolean;
  onClose: () => void;
  /** Settle transactions marks an invoice; Marked for settlement only shows the marked one. */
  mode: 'settle' | 'marked';
  /** Party account (and name) the payment line is for. */
  accountLabel: string;
  /** "GJ-26-000003144 : RV-26-003096": the journal and voucher of the line. */
  lineLabel: string;
  invoices: JournalOpenInvoice[];
  loading: boolean;
  error: string | null;
  /** The open transaction this line already marks. */
  markedTransRecId: number;
  /** The line's payment amount and currency, for the totals. */
  paymentAmount: number;
  paymentCurrency: string;
  canMark: (invoice: JournalOpenInvoice) => boolean;
  onMark: (invoice: JournalOpenInvoice) => void;
  /** Present when the marking may be cleared. */
  onClearMarking?: () => void;
  money: (value: number) => string;
}

/**
 * D365 Settle transactions for <party> opened from a payment journal line (and its read-only
 * Marked for settlement view). The journal marks one open invoice whose amount and currency equal
 * the payment; posting the journal settles it. Shared by customer and vendor payment journals.
 */
export function JournalSettleTransactionsDialog({
  open,
  onClose,
  mode,
  accountLabel,
  lineLabel,
  invoices,
  loading,
  error,
  markedTransRecId,
  paymentAmount,
  paymentCurrency,
  canMark,
  onMark,
  onClearMarking,
  money,
}: JournalSettleTransactionsDialogProps): React.ReactElement | null {
  const [tab, setTab] = React.useState<SettleTab>('Overview');
  const [activeId, setActiveId] = React.useState('');
  if (!open) return null;

  const marked = mode === 'marked';
  const rows: Row[] = invoices
    .filter((invoice) => !marked || invoice.transRecId === markedTransRecId)
    .map((invoice) => ({ ...invoice, id: String(invoice.transRecId) }));
  const active = rows.find((row) => row.id === activeId) ?? rows[0] ?? null;
  const markedRow = rows.find((row) => row.transRecId === markedTransRecId) ?? null;
  const settlementBalance = markedRow ? markedRow.amount : 0;

  const columns: ColumnDef<Row>[] = [
    ...(marked
      ? []
      : [
          {
            field: 'mark',
            headerName: 'Mark',
            width: 60,
            align: 'center',
            renderCell: ({ row }: { row: Row }) => (
              <Checkbox
                size="small"
                checked={row.transRecId === markedTransRecId}
                disabled={!canMark(row)}
                onChange={() => onMark(row)}
                slotProps={{ input: { 'aria-label': `Mark ${row.invoice}` } }}
              />
            ),
          } as ColumnDef<Row>,
        ]),
    { field: 'voucher', headerName: 'Voucher', width: 150 },
    {
      field: 'transDate',
      headerName: 'Date',
      width: 110,
      valueGetter: ({ row }) => plainDate(row.transDate),
    },
    {
      field: 'dueDate',
      headerName: 'Due date',
      width: 110,
      valueGetter: ({ row }) => plainDate(row.dueDate),
    },
    { field: 'invoice', headerName: 'Invoice', width: 150 },
    { field: 'paymentMode', headerName: 'Method of payment', width: 140 },
    {
      field: 'amount',
      headerName: 'Amount in transaction currency',
      width: 170,
      align: 'right',
      renderCell: ({ row }) => money(row.amount),
    },
    { field: 'currencyCode', headerName: 'Currency', width: 90 },
    { field: 'description', headerName: 'Description', width: 200 },
  ];

  const money0 = (value?: number) => (value === undefined ? '' : money(value));
  const detailColumns: Record<
    Exclude<SettleTab, 'Overview' | 'Financial dimensions' | 'Withholding tax'>,
    (row: Row) => ReadOnlyFieldColumn[]
  > = {
    General: (row) => [
      [{ fields: [{ label: 'Invoice', value: row.invoice, kind: 'lookup' }] }],
      [{ fields: [{ label: 'Voucher', value: row.voucher }] }],
      [{ fields: [{ label: 'Date', value: plainDate(row.transDate) }] }],
      [{ fields: [{ label: 'Description', value: row.description }] }],
    ],
    Payment: (row) => [
      [
        {
          title: 'Payment',
          fields: [
            { label: 'Due date', value: plainDate(row.dueDate) },
            { label: 'Payment reference', value: row.paymentReference },
          ],
        },
      ],
      [
        {
          fields: [
            { label: 'Method of payment', value: row.paymentMode, kind: 'lookup' },
            { label: 'Terms of payment', value: row.paymentTerms },
          ],
        },
      ],
      [
        {
          fields: [{ label: 'Prepayment journal voucher', value: row.prepayment, kind: 'toggle' }],
        },
      ],
      [
        {
          title: 'Amount',
          fields: [
            { label: 'Currency', value: row.currencyCode, kind: 'lookup' },
            {
              label: 'Original amount currency',
              value: money0(row.originalAmountCur),
              kind: 'number',
            },
            { label: 'Amount in transaction currency', value: money(row.amount), kind: 'number' },
            { label: 'Amount', value: money0(row.amountMst), kind: 'number' },
          ],
        },
      ],
    ],
    Settlement: (row) => [
      [
        {
          title: 'Settlement',
          fields: [
            {
              label: 'Original amount currency',
              value: money0(row.originalAmountCur),
              kind: 'number',
            },
            { label: 'Settled amount', value: money0(row.settledAmountCur), kind: 'number' },
            { label: 'Amount to settle', value: money(row.amount), kind: 'number' },
          ],
        },
      ],
    ],
    'Cash discount': (row) => [
      [
        {
          title: 'Cash discount',
          fields: [
            { label: 'Cash discount', value: row.cashDiscCode },
            { label: 'Cash discount date', value: plainDate(row.cashDiscDate) },
            { label: 'Cash discount amount', value: money0(row.possibleCashDisc), kind: 'number' },
          ],
        },
      ],
    ],
  };

  const totalsCell = (value: string) => (
    <Box sx={{ width: 110 }}>
      <EditableViewField label="" value={value} numeric />
    </Box>
  );

  return (
    <AppActionDrawer
      open
      onClose={onClose}
      width={1400}
      appearance="posting"
      viewLabel={marked ? lineLabel : 'Standard view'}
      title={marked ? 'Marked for settlement' : `Settle transactions for ${accountLabel}`}
      actions={
        <>
          {onClearMarking && !marked ? (
            <Button disabled={!markedRow} onClick={onClearMarking}>
              Clear marking
            </Button>
          ) : null}
          <Button variant="contained" onClick={onClose}>
            OK
          </Button>
          {!marked && (
            <Box component="span" title="Settle remainder is not available for this journal.">
              <Button disabled>Settle remainder</Button>
            </Box>
          )}
        </>
      }
    >
      <Stack sx={{ gap: 1.5 }}>
        <Tabs value={tab} onChange={(_, next: SettleTab) => setTab(next)} variant="scrollable">
          {(marked ? (['Overview', 'General'] as SettleTab[]) : SETTLE_TABS).map((id) => (
            <Tab key={id} value={id} label={id} disabled={UNSUPPORTED_TABS.includes(id)} />
          ))}
        </Tabs>
        {!marked && (
          <Alert severity="info">
            Mark one open invoice with the payment&apos;s amount and currency, then post the journal
            to settle it. A payment can also post on account and settle later.
          </Alert>
        )}
        {error && <Alert severity="error">{error}</Alert>}
        {loading ? (
          <LoadingState message="Loading open transactions…" />
        ) : tab === 'Overview' ? (
          <DataGrid<Row>
            rows={rows}
            columns={columns}
            height={300}
            getRowId={(row) => row.id}
            selectedIds={active ? [active.id] : []}
            onRowClick={(row) => setActiveId(row.id)}
            onSelectionChange={(ids) => setActiveId(String(ids.at(-1) ?? ''))}
            selectionMode="single"
            rowHeight={31}
            hideAddRowButton
            hideInlineEditActions
            storageKey={marked ? 'journal.marked-for-settlement' : 'journal.settle-transactions'}
          />
        ) : active && tab in detailColumns ? (
          <ReadOnlyFieldGroups
            columns={detailColumns[tab as keyof typeof detailColumns](active)}
            yesLabel="Yes"
            noLabel="No"
            columnWidth={170}
          />
        ) : (
          <Typography sx={{ p: 2, fontSize: 12, color: 'text.secondary' }}>
            No open transaction selected.
          </Typography>
        )}
        {!marked && (
          <Box role="table" aria-label="Settlement totals">
            <Typography sx={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', mb: 1 }}>
              Totals
            </Typography>
            <Stack direction="row" sx={{ gap: 1, alignItems: 'end', mb: 0.5 }}>
              <Box sx={{ width: 200 }} />
              {['Payment amount', 'Settlement balance'].map((label) => (
                <Typography
                  key={label}
                  sx={{ width: 110, fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}
                >
                  {label}
                </Typography>
              ))}
            </Stack>
            <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
              <Typography sx={{ width: 200, fontSize: 11, textTransform: 'uppercase' }}>
                Payment currency: {paymentCurrency}
              </Typography>
              {totalsCell(money(paymentAmount))}
              {totalsCell(money(paymentAmount - settlementBalance))}
            </Stack>
          </Box>
        )}
      </Stack>
    </AppActionDrawer>
  );
}
