import React from 'react';
import { Alert, Button, Tab, Tabs, TextField, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { AppActionDrawer } from '@shared/components/dialogs/AppActionDrawer';
import { ErrorState } from '@shared/components/feedback/ErrorState';
import { LoadingState } from '@shared/components/feedback/LoadingState';
import { partyTransOpenApi, type PartyTransOpenRow } from './partyTransOpenApi';
import { settlementDate, settlementMoney } from './settlementFormat';
import type { PartySettlementRole } from './types';
import { errorMessage } from '@core/errors/errorMessage';

type Row = PartyTransOpenRow & { id: string };

export interface EditOpenTransactionsDrawerProps {
  open: boolean;
  role: PartySettlementRole;
  /** CustTrans / VendTrans record of the selected transaction. */
  transRecId: number;
  /** "CINV-VC-26-00005892 : 2026-04-07", shown under the title. */
  caption: string;
  /** Without edit permission the due dates are read only. */
  canEdit: boolean;
  onClose: () => void;
  /** Called after a due date changed, so inquiries that show it reload. */
  onChanged: () => void;
}

/**
 * D365 "Edit" of a customer or vendor transaction (CustTransOpen / VendTransOpen): the open parts of
 * the transaction with their due dates. Only the due date changes after posting; each change is
 * saved when the date is entered.
 */
export function EditOpenTransactionsDrawer({
  open,
  role,
  transRecId,
  caption,
  canEdit,
  onClose,
  onChanged,
}: EditOpenTransactionsDrawerProps): React.ReactElement | null {
  const { t, isRtl } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const [error, setError] = React.useState('');
  const [saving, setSaving] = React.useState<number | null>(null);
  const query = useQuery({
    queryKey: ['party-open-transactions', role, company, transRecId],
    queryFn: ({ signal }) => partyTransOpenApi.list(role, transRecId, signal),
    enabled: open && Boolean(company) && transRecId > 0,
  });
  React.useEffect(() => {
    if (open) setError('');
  }, [open, transRecId]);
  if (!open) return null;

  const money = settlementMoney(isRtl);
  const label = (key: string, fallback: string) => t(`partyTransOpen.fields.${key}`, fallback);
  const changeDueDate = async (row: Row, dueDate: string) => {
    if (!dueDate || dueDate === settlementDate(row.dueDate)) return;
    setSaving(row.recId);
    setError('');
    try {
      await partyTransOpenApi.updateDueDate(role, row.recId, dueDate);
      await query.refetch();
      onChanged();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setSaving(null);
    }
  };
  const amount = (
    field: 'amountMst' | 'amountCur' | 'possibleCashDisc',
    header: string
  ): ColumnDef<Row> => ({
    field,
    headerName: header,
    width: 150,
    align: 'right',
    headerAlign: 'right',
    renderCell: ({ row }) => money(row[field]),
  });
  const columns: ColumnDef<Row>[] = [
    {
      preview: { entity: role === 'customer' ? 'customer' : 'vendor' },
      field: 'accountNum',
      headerName: label(
        role === 'customer' ? 'customerAccount' : 'vendorAccount',
        role === 'customer' ? 'Customer account' : 'Vendor account'
      ),
      width: 150,
    },
    {
      field: 'transDate',
      headerName: label('date', 'Date'),
      width: 150,
      valueGetter: ({ row }) => settlementDate(row.transDate),
    },
    amount('amountMst', label('amount', 'Amount')),
    amount('amountCur', label('amountCur', 'Amount in transaction currency')),
    {
      field: 'dueDate',
      headerName: label('dueDate', 'Due date'),
      width: 160,
      renderCell: ({ row }) =>
        canEdit ? (
          <TextField
            type="date"
            size="small"
            variant="standard"
            defaultValue={settlementDate(row.dueDate)}
            disabled={saving === row.recId}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
            onBlur={(event) => void changeDueDate(row, event.target.value)}
            slotProps={{ htmlInput: { 'aria-label': label('dueDate', 'Due date') } }}
          />
        ) : (
          settlementDate(row.dueDate)
        ),
    },
    {
      field: 'cashDiscDate',
      headerName: label('cashDiscDate', 'Cash discount date'),
      width: 150,
      valueGetter: ({ row }) => settlementDate(row.cashDiscDate),
    },
    amount('possibleCashDisc', label('cashDiscount', 'Cash discount')),
  ];
  const rows: Row[] = (query.data ?? []).map((row) => ({ ...row, id: String(row.recId) }));

  return (
    <AppActionDrawer
      open
      onClose={onClose}
      width={1500}
      busy={saving !== null}
      viewLabel={t('partySettlement.standardView')}
      title={t('partyTransOpen.title', 'Open transactions')}
      actions={
        <Button variant="outlined" onClick={onClose} disabled={saving !== null}>
          {t('common.close')}
        </Button>
      }
    >
      <Typography variant="caption" sx={{ display: 'block', mt: 1 }}>
        {caption}
      </Typography>
      <Tabs value="open" sx={{ mb: 1 }}>
        <Tab value="open" label={t('partyTransOpen.tabs.open', 'Open')} />
        <Tab
          value="cashDiscount"
          disabled
          label={t('partyTransOpen.tabs.cashDiscount', 'Cash discount')}
        />
        <Tab
          value="collections"
          disabled
          label={t('partyTransOpen.tabs.collections', 'Collections')}
        />
      </Tabs>
      {error && (
        <Alert severity="error" sx={{ mb: 1 }}>
          {error}
        </Alert>
      )}
      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
      ) : rows.length === 0 ? (
        <Alert severity="info">
          {t('partyTransOpen.noOpen', 'The transaction is fully settled; nothing is open.')}
        </Alert>
      ) : (
        <DataGrid<Row>
          rows={rows}
          columns={columns}
          height={420}
          getRowId={(row) => row.id}
          rowHeight={36}
          hideAddRowButton
          hideInlineEditActions
          storageKey={`party-open-transactions.${role}`}
        />
      )}
    </AppActionDrawer>
  );
}
