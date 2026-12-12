import React from 'react';
import { Alert, Button, CircularProgress } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { usePermission } from '@core/permissions/usePermission';
import { PERMISSIONS } from '@core/permissions/permissions';
import { TabularDetailPanel } from '@patterns/list-details/TabularDetailPanel';
import { ConfirmationDialog } from '@shared/components/dialogs/ConfirmationDialog';
import type { ColumnDef, DataGridHandle } from '@shared/components/data-grid/types';
import {
  paymentDayLineApi as api,
  type PaymentDay,
  type PaymentDayLine,
} from '../api/paymentDayApi';
import { errorMessage } from '@core/errors/errorMessage';

const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

/** D365 Payment day lines: a weekday (Week) or a day of the month (Month) per line. */
export function PaymentDayLines({ paymentDay }: { paymentDay: PaymentDay }): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const client = useQueryClient();
  const queryKey = ['payment-day-lines', company, paymentDay.paymDayId];
  const query = useQuery({
    queryKey,
    enabled: paymentDay.recId > 0,
    queryFn: async ({ signal }) =>
      (await api.list(signal)).filter((line) => line.paymDayId === paymentDay.paymDayId),
  });
  const canCreate = usePermission(PERMISSIONS.PAYMENT_TERM_CREATE).hasPermission;
  const canEdit = usePermission(PERMISSIONS.PAYMENT_TERM_EDIT).hasPermission;
  const canDelete = usePermission(PERMISSIONS.PAYMENT_TERM_DELETE).hasPermission;
  const grid = React.useRef<DataGridHandle>(null);
  const [selectedIds, setSelectedIds] = React.useState<(string | number)[]>([]);
  const [deleting, setDeleting] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const rows = query.data ?? [];
  const columns: ColumnDef<PaymentDayLine>[] = [
    {
      field: 'weekMonth',
      headerName: 'paymentDays.weekMonth',
      type: 'singleSelect',
      width: 150,
      editable: canEdit,
      valueOptions: [
        { value: 0, label: t('paymentDays.week') },
        { value: 1, label: t('paymentDays.month') },
      ],
    },
    {
      field: 'dayOfWeek',
      headerName: 'paymentDays.dayOfWeek',
      type: 'singleSelect',
      width: 150,
      editable: canEdit,
      valueOptions: [
        { value: 0, label: '' },
        ...WEEKDAYS.map((day, index) => ({
          value: index + 1,
          label: t(`paymentDays.days.${day}`),
        })),
      ],
    },
    {
      field: 'dayOfMonth',
      headerName: 'paymentDays.dayOfMonth',
      type: 'number',
      width: 130,
      editable: canEdit,
      valueGetter: ({ row }) => (row.weekMonth === 1 ? row.dayOfMonth : ''),
    },
  ];
  const newLine = (): PaymentDayLine => ({
    id: `new-${crypto.randomUUID()}`,
    recId: 0,
    paymDayId: paymentDay.paymDayId,
    weekMonth: 0,
    dayOfWeek: 0,
    dayOfMonth: 0,
  });
  const save = async (partial: Partial<PaymentDayLine>, isNew: boolean) => {
    if (isNew ? !canCreate : !canEdit) throw new Error(t('errors.accessDenied'));
    const merged = { ...newLine(), ...partial, paymDayId: paymentDay.paymDayId };
    const weekMonth = Number(merged.weekMonth);
    // A Week line keeps only its weekday, a Month line only its day of month.
    const row = {
      ...merged,
      weekMonth,
      dayOfWeek: weekMonth === 0 ? Number(merged.dayOfWeek) : 0,
      dayOfMonth: weekMonth === 1 ? Number(merged.dayOfMonth) : 0,
    };
    if (weekMonth === 0 && !row.dayOfWeek) throw new Error(t('paymentDays.validation.dayOfWeek'));
    if (
      weekMonth === 1 &&
      !(Number.isInteger(row.dayOfMonth) && row.dayOfMonth >= 1 && row.dayOfMonth <= 31)
    )
      throw new Error(t('paymentDays.validation.dayOfMonth'));
    const saved = await (isNew ? api.create(row) : api.update(row));
    await client.cancelQueries({ queryKey });
    client.setQueryData<PaymentDayLine[]>(queryKey, (current = []) =>
      isNew
        ? [...current, saved]
        : current.map((line) => (line.recId === saved.recId ? saved : line))
    );
  };
  const remove = async () => {
    const row = rows.find((line) => selectedIds.includes(line.id));
    if (!row || !canDelete || busy) return;
    setBusy(true);
    setError('');
    try {
      await api.delete(row);
      await client.cancelQueries({ queryKey });
      client.setQueryData<PaymentDayLine[]>(queryKey, (current = []) =>
        current.filter((line) => line.recId !== row.recId)
      );
      setSelectedIds([]);
      setDeleting(false);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  };
  if (!paymentDay.recId) return <Alert severity="info">{t('paymentDays.saveFirst')}</Alert>;
  if (query.isLoading) return <CircularProgress size={22} />;
  if (query.isError)
    return (
      <Alert
        severity="error"
        action={<Button onClick={() => void query.refetch()}>{t('actions.refresh')}</Button>}
      >
        {query.error.message}
      </Alert>
    );
  return (
    <>
      {error && <Alert severity="error">{error}</Alert>}
      <TabularDetailPanel
        rows={rows}
        columns={columns}
        gridRef={grid}
        masterForm
        height={420}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        storageKey="payment-days.lines"
        addLabel={t('actions.add')}
        removeLabel={t('actions.remove')}
        disabled={busy}
        onNewRow={newLine}
        onRowSave={save}
        onAdd={canCreate ? () => grid.current?.startAddRow() : undefined}
        onRemove={canDelete ? () => setDeleting(true) : undefined}
      />
      <ConfirmationDialog
        open={deleting}
        loading={busy}
        onClose={() => setDeleting(false)}
        onConfirm={() => void remove()}
        message={t('paymentDays.confirmDeleteLine')}
        confirmLabel={t('actions.remove')}
      />
    </>
  );
}
