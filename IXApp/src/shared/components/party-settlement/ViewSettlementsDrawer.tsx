import React from 'react';
import { Alert, Box, Button, Stack, Tab, Tabs, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { UnavailableCommandButton } from '@shared/components/action-pane/UnavailableCommandButton';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { AppActionDrawer } from '@shared/components/dialogs/AppActionDrawer';
import { ErrorState } from '@shared/components/feedback/ErrorState';
import { LoadingState } from '@shared/components/feedback/LoadingState';
import { partySettlementApi } from './partySettlementApi';
import { settlementDate, settlementMoney } from './settlementFormat';
import type { PartySettledTransaction, PartySettlementRole } from './types';

type Row = PartySettledTransaction & { id: string };

export interface ViewSettlementsDrawerProps {
  open: boolean;
  role: PartySettlementRole;
  accountNum: string;
  /** CustTrans / VendTrans record of the selected transaction. */
  transRecId: number;
  /** "CINV-VC-26-00005892 : Sama Meza Trading Est", shown under the title. */
  caption: string;
  onClose: () => void;
  /** Settlement history of the transaction (D365 "View history"). */
  onViewHistory?: () => void;
  /** Opens the subledger's Settle transactions form, when the caller has one. */
  onSettleTransactions?: () => void;
}

/**
 * D365 "View settlements" for a customer or vendor transaction: the transaction itself and every
 * transaction it was settled against, with the amount each settlement moved. Read-only.
 */
export function ViewSettlementsDrawer({
  open,
  role,
  accountNum,
  transRecId,
  caption,
  onClose,
  onViewHistory,
  onSettleTransactions,
}: ViewSettlementsDrawerProps): React.ReactElement | null {
  const { t, isRtl } = useAppTranslation();
  const tr = t as (key: string, fallback?: string) => string;
  const company = useCompanyStore((state) => state.currentCompany);
  const [selectedId, setSelectedId] = React.useState<string>('');
  const query = useQuery({
    queryKey: ['party-settlements', role, company, accountNum, 'settled', transRecId],
    queryFn: ({ signal }) =>
      partySettlementApi.settledTransactions(role, accountNum, transRecId, signal),
    enabled: open && Boolean(company && accountNum && transRecId > 0),
  });
  if (!open) return null;
  const money = settlementMoney(isRtl);
  const rows: Row[] = (query.data ?? []).map((row) => ({ ...row, id: String(row.recId) }));
  const amount = (
    field: 'documentAmountCur' | 'amountSettledCur' | 'amountSettledMst' | 'balanceCur',
    width: number
  ): ColumnDef<Row> => ({
    field,
    headerName: `partySettlement.fields.${field}`,
    width,
    align: 'right',
    headerAlign: 'right',
    renderCell: ({ row }) => money(row[field]),
  });
  const columns: ColumnDef<Row>[] = [
    { field: 'voucher', headerName: 'partySettlement.fields.voucher', width: 170 },
    amount('documentAmountCur', 140),
    {
      field: 'settlementDate',
      headerName: 'partySettlement.fields.settlementDate',
      width: 130,
      valueGetter: ({ row }) => settlementDate(row.settlementDate),
    },
    amount('amountSettledCur', 170),
    {
      preview: { entity: 'currency' },
      field: 'currencyCode',
      headerName: 'partySettlement.fields.currencyCode',
      width: 90,
    },
    amount('amountSettledMst', 140),
    amount('balanceCur', 120),
    {
      field: 'transactionType',
      headerName: 'partySettlement.fields.transactionType',
      width: 150,
      valueGetter: ({ row }) =>
        tr(`customerInquiry.transTypes.${row.transactionType}`, row.transactionType),
    },
    {
      field: 'paymentReference',
      headerName: 'partySettlement.fields.paymentReference',
      width: 180,
    },
    { field: 'invoice', headerName: 'partySettlement.fields.invoice', width: 150 },
    {
      field: 'company',
      headerName: 'partySettlement.fields.company',
      width: 110,
      valueGetter: ({ row }) => row.company.toLowerCase(),
    },
  ];
  const selected = rows.find((row) => row.id === selectedId) ?? null;

  return (
    <AppActionDrawer
      open
      onClose={onClose}
      width={1750}
      appearance="posting"
      viewLabel={t('partySettlement.standardView')}
      title={t('partySettlement.viewSettlements')}
      actions={
        <Button variant="contained" onClick={onClose}>
          {t('common.ok')}
        </Button>
      }
    >
      <Typography variant="caption" sx={{ display: 'block', mt: 1 }}>
        {caption}
      </Typography>
      <Tabs value="all" sx={{ mb: 1 }}>
        <Tab value="all" label={t('partySettlement.allSettlements')} />
      </Tabs>
      <Stack direction="row" sx={{ gap: 0.5, flexWrap: 'wrap', mb: 1 }}>
        <UnavailableCommandButton label={t('partySettlement.actions.viewRelated')} />
        <Button disabled={!onViewHistory} onClick={onViewHistory}>
          {t('partySettlement.actions.viewHistory')}
        </Button>
        <UnavailableCommandButton label={t('partySettlement.actions.viewAccounting')} />
        <UnavailableCommandButton label={t('partySettlement.actions.export')} />
        <Button disabled={!onSettleTransactions} onClick={onSettleTransactions}>
          {t('partySettlement.actions.settleTransactions')}
        </Button>
      </Stack>
      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
      ) : (
        <Box>
          {rows.length === 1 && (
            <Alert severity="info" sx={{ mb: 1 }}>
              {t('partySettlement.notSettled')}
            </Alert>
          )}
          <DataGrid<Row>
            rows={rows}
            columns={columns}
            height={420}
            getRowId={(row) => row.id}
            selectionMode="single"
            selectedIds={selected ? [selected.id] : []}
            onRowClick={(row) => setSelectedId(row.id)}
            onSelectionChange={(ids) => setSelectedId(String(ids.at(-1) ?? ''))}
            rowHeight={31}
            hideAddRowButton
            hideInlineEditActions
            storageKey={`party-settlement.view-settlements.${role}`}
          />
        </Box>
      )}
    </AppActionDrawer>
  );
}
