import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import type { ColumnDef } from '@shared/components/data-grid/types';
import {
  EditOpenTransactionsDrawer,
  UndoSettlementDrawer,
  ViewSettlementsDrawer,
} from '@modules/Shared/components/party-settlement';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../../general-ledger/routes/generalLedgerRoutePaths';
import { vendTransApi, type VendTransRow } from '../api/vendTransApi';

const money = (value: number) =>
  value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const date = (value: string) => (value && !value.startsWith('0001') ? value.slice(0, 10) : '');
const transTypes: Record<number, string> = {
  3: 'Purchase order',
  14: 'Vendor',
  15: 'Payment',
  17: 'Bank',
  24: 'Settlement',
};

/** D365 VendTrans form: the transactions of one vendor. Edit changes only an open due date. */
export function VendTrans() {
  const company = useCompanyStore((state) => state.currentCompany);
  const { accountNum = '' } = useParams();
  const navigate = useNavigate();
  const { t } = useAppTranslation();
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<'edit' | 'view' | 'undo' | null>(null);
  const [selected, setSelected] = useState<VendTransRow | null>(null);
  const subject = (row: VendTransRow) => `${row.voucher} : ${date(row.transDate)}`;
  const history = (row: VendTransRow | null) =>
    navigate(
      GENERAL_LEDGER_ROUTE_PATHS.vendSettlement(
        accountNum,
        row?.recId,
        row ? subject(row) : undefined
      )
    );
  const query = useQuery({
    queryKey: ['vendor-transactions', company, accountNum],
    queryFn: ({ signal }) => vendTransApi.list(accountNum, signal),
    enabled: !!accountNum,
  });
  const columns = useMemo<ColumnDef<VendTransRow>[]>(
    () => [
      {
        field: 'transDate',
        headerName: 'Date',
        width: 110,
        valueGetter: ({ row }) => date(row.transDate),
      },
      { field: 'voucher', headerName: 'Voucher', width: 150 },
      { field: 'invoice', headerName: 'Invoice', width: 140 },
      {
        field: 'transType',
        headerName: 'Transaction type',
        width: 140,
        valueGetter: ({ row }) => transTypes[row.transType] ?? String(row.transType),
      },
      { field: 'txt', headerName: 'Description', width: 240 },
      {
        field: 'amountCur',
        headerName: 'Amount in transaction currency',
        width: 170,
        type: 'number',
        valueGetter: ({ row }) => money(row.amountCur),
      },
      { field: 'currencyCode', headerName: 'Currency', width: 90 },
      {
        field: 'amountMst',
        headerName: 'Amount',
        width: 130,
        type: 'number',
        valueGetter: ({ row }) => money(row.amountMst),
      },
      {
        field: 'balance',
        headerName: 'Balance',
        width: 130,
        type: 'number',
        valueGetter: ({ row }) => money(row.amountCur - row.settleAmountCur),
      },
      {
        field: 'dueDate',
        headerName: 'Due date',
        width: 110,
        valueGetter: ({ row }) => date(row.dueDate),
      },
      {
        field: 'closed',
        headerName: 'Closed',
        width: 110,
        valueGetter: ({ row }) => date(row.closed),
      },
    ],
    []
  );
  return (
    <>
      <SimpleListPage<VendTransRow>
        title="Vendor transactions"
        contextLabel={`Vendor transactions | ${accountNum}`}
        recordTableName="VendTrans"
        columns={columns}
        dataSource={{
          type: 'controlled',
          rows: query.data ?? [],
          loading: query.isLoading,
          error: query.error?.message,
          refresh: () => void query.refetch(),
        }}
        enterpriseConfig={{
          readOnly: true,
          backCommand: { onClick: () => navigate(-1) },
          getCommands: (row) => [
            {
              id: 'edit-open',
              label: t('customerInquiry.actions.edit'),
              requiresSelection: true,
              disabled: !row,
              onClick: () => {
                if (!row) return;
                setSelected(row);
                setDialog('edit');
              },
            },
            {
              id: 'view-settlements',
              label: t('customerInquiry.actions.viewSettlements'),
              requiresSelection: true,
              disabled: !row,
              onClick: () => {
                if (!row) return;
                setSelected(row);
                setDialog('view');
              },
            },
            {
              id: 'undo-settlement',
              label: t('customerInquiry.actions.undoSettlement'),
              onClick: () => setDialog('undo'),
            },
            {
              id: 'settlement-history',
              label: t('customerInquiry.actions.settlementHistory'),
              onClick: () => history(row ?? null),
            },
            {
              id: 'voucher',
              label: 'Voucher',
              requiresSelection: true,
              disabled: !row?.voucher,
              onClick: () =>
                row &&
                navigate(
                  `${GENERAL_LEDGER_ROUTE_PATHS.VOUCHER_TRANSACTIONS}?voucher=${encodeURIComponent(row.voucher)}`
                ),
            },
          ],
        }}
        dataGridProps={{ storageKey: `VendTrans:${company}` }}
      />
      {selected && (
        <EditOpenTransactionsDrawer
          open={dialog === 'edit'}
          role="vendor"
          transRecId={selected.recId}
          caption={subject(selected)}
          canEdit={hasPermission(PERMISSIONS.VENDOR_TRANSACTION_EDIT)}
          onClose={() => setDialog(null)}
          onChanged={() =>
            void queryClient.invalidateQueries({
              predicate: (entry) =>
                ['vendor-transactions', 'party-aging'].includes(String(entry.queryKey[0])),
            })
          }
        />
      )}
      {selected && (
        <ViewSettlementsDrawer
          open={dialog === 'view'}
          role="vendor"
          accountNum={accountNum}
          transRecId={selected.recId}
          caption={subject(selected)}
          onClose={() => setDialog(null)}
          onViewHistory={() => history(selected)}
        />
      )}
      <UndoSettlementDrawer
        open={dialog === 'undo'}
        role="vendor"
        accountNum={accountNum}
        canReverse={hasPermission(PERMISSIONS.VENDOR_PAYMENT_POST)}
        onClose={() => setDialog(null)}
        onReversed={() =>
          void queryClient.invalidateQueries({
            predicate: (entry) =>
              ['vendor-transactions', 'party-settlements', 'party-balance-currency'].includes(
                String(entry.queryKey[0])
              ),
          })
        }
        onSettlementHistory={() => history(null)}
      />
    </>
  );
}
