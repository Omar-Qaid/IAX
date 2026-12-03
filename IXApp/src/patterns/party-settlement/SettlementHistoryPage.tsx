import React from 'react';
import { Box, Tab, Tabs } from '@mui/material';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import { ActionPaneButton } from '@shared/components/action-pane/ActionPaneButton';
import type { ColumnDef } from '@shared/components/data-grid/types';
import {
  settlementDate,
  settlementMoney,
  type PartySettlementRole,
  type PartySettlementRow,
} from '@shared/components/party-settlement';

type Row = PartySettlementRow & { id: string };
type HistoryTab = 'settlement' | 'transactions' | 'cashDiscount';
type AmountField =
  | 'amountSettledCur'
  | 'amountSettledMst'
  | 'offsetAmountCur'
  | 'cashDiscountUsed'
  | 'exchangeAdjustment';

export interface SettlementHistoryPageProps {
  role: PartySettlementRole;
  /** "CINV-VC-26-00005892 : 2/19/2026", or the account when the whole account is shown. */
  subject: string;
  rows: PartySettlementRow[] | undefined;
  loading: boolean;
  error?: string | null;
  refresh: () => void;
  /** Opens the voucher transactions of the selected settlement voucher. */
  onSettlementVoucher?: (row: PartySettlementRow) => void;
}

/**
 * Shared read-only layout of D365 CustSettlement / VendSettlement ("Settlement history"): the
 * settlements of one transaction, or of an account, on the Settlement, Transactions and Cash
 * discount tabs. Feature pages own the query, permissions and navigation.
 */
export function SettlementHistoryPage({
  role,
  subject,
  rows,
  loading,
  error,
  refresh,
  onSettlementVoucher,
}: SettlementHistoryPageProps): React.ReactElement {
  const { t, isRtl } = useAppTranslation();
  const [tab, setTab] = React.useState<HistoryTab>('settlement');
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const money = settlementMoney(isRtl);
  const data = React.useMemo<Row[]>(
    () => (rows ?? []).map((row) => ({ ...row, id: String(row.recId) })),
    [rows]
  );
  const selected = data.find((row) => row.id === selectedId) ?? null;
  const amount = (field: AmountField, width: number): ColumnDef<Row> => ({
    field,
    headerName: `partySettlement.fields.${field}`,
    width,
    align: 'right',
    headerAlign: 'right',
    renderCell: ({ row }) => money(row[field]),
  });
  const date = (
    field: 'settlementDate' | 'transDate' | 'dueDate',
    width = 130
  ): ColumnDef<Row> => ({
    field,
    headerName: `partySettlement.fields.${field === 'transDate' ? 'date' : field}`,
    width,
    valueGetter: ({ row }) => settlementDate(row[field]),
  });
  const company = (field: 'company' | 'offsetCompany', header: string): ColumnDef<Row> => ({
    field,
    headerName: `partySettlement.fields.${header}`,
    width: 130,
    valueGetter: ({ row }) => row[field].toLowerCase(),
  });
  const columns: Record<HistoryTab, ColumnDef<Row>[]> = {
    settlement: [
      date('settlementDate', 140),
      { field: 'offsetVoucher', headerName: 'partySettlement.fields.offsetVoucher', width: 170 },
      { field: 'offsetInvoice', headerName: 'partySettlement.fields.offsetInvoice', width: 150 },
      { field: 'offsetAccountNum', headerName: 'partySettlement.fields.account', width: 130 },
      company('offsetCompany', 'companyAccounts'),
      { field: 'createdBy', headerName: 'partySettlement.fields.createdBy', width: 140 },
      {
        field: 'offsetCurrencyCode',
        headerName: 'partySettlement.fields.offsetCurrency',
        width: 110,
      },
      amount('offsetAmountCur', 140),
      amount('amountSettledCur', 140),
      { field: 'currencyCode', headerName: 'partySettlement.fields.settledCurrency', width: 120 },
      amount('cashDiscountUsed', 120),
      amount('exchangeAdjustment', 170),
    ],
    transactions: [
      {
        field: 'settlementVoucher',
        headerName: 'partySettlement.fields.settlementVoucher',
        width: 170,
      },
      date('settlementDate', 140),
      { field: 'voucher', headerName: 'partySettlement.fields.voucher', width: 170 },
      { field: 'invoice', headerName: 'partySettlement.fields.invoice', width: 150 },
      date('transDate', 120),
      date('dueDate', 120),
      amount('amountSettledCur', 170),
      { field: 'currencyCode', headerName: 'partySettlement.fields.currencyCode', width: 90 },
      amount('amountSettledMst', 150),
      company('company', 'company'),
    ],
    cashDiscount: [
      {
        field: 'settlementVoucher',
        headerName: 'partySettlement.fields.settlementVoucher',
        width: 170,
      },
      date('settlementDate', 140),
      { field: 'invoice', headerName: 'partySettlement.fields.invoice', width: 150 },
      amount('cashDiscountUsed', 140),
      { field: 'currencyCode', headerName: 'partySettlement.fields.currencyCode', width: 90 },
    ],
  };
  const title = t(`partySettlement.historyTitle.${role}`);

  return (
    <SimpleListPage<Row>
      title={title}
      recordTableName={role === 'customer' ? 'CustSettlement' : 'VendSettlement'}
      actionPane={
        <ActionPaneButton
          label={t('partySettlement.actions.settlementVoucher')}
          disabled={!selected || !onSettlementVoucher}
          onClick={() => selected && onSettlementVoucher?.(selected)}
        />
      }
      columns={columns[tab]}
      enterpriseConfig={{
        readOnly: true,
        contextLabel: `${title} | ${subject}`,
        getAuditRecordId: (row) => row.recId,
        searchFields: [
          { field: 'settlementVoucher', label: t('partySettlement.fields.settlementVoucher') },
          { field: 'offsetVoucher', label: t('partySettlement.fields.offsetVoucher') },
          { field: 'invoice', label: t('partySettlement.fields.invoice') },
        ],
      }}
      dataSource={{ type: 'controlled', rows: data, refresh }}
      loading={loading}
      error={error}
      onRetry={refresh}
      dataGridProps={{
        storageKey: `party-settlement.history.${role}.${tab}`,
        selectionMode: 'single',
        selectedIds: selected ? [selected.id] : [],
        onSelectionChange: (ids) => setSelectedId(ids[0] === undefined ? null : String(ids[0])),
      }}
      filterBar={
        <Box sx={{ mx: { xs: 1, sm: 2.5 } }}>
          <Tabs value={tab} onChange={(_, value: HistoryTab) => setTab(value)}>
            {(['settlement', 'transactions', 'cashDiscount'] as const).map((id) => (
              <Tab key={id} value={id} label={t(`partySettlement.historyTabs.${id}`)} />
            ))}
          </Tabs>
        </Box>
      }
    />
  );
}
