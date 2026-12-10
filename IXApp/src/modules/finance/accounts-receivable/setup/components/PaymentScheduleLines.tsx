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
  paymentScheduleLineApi as api,
  type PaymentSchedule,
  type PaymentScheduleLine,
} from '../api/paymentScheduleApi';
import { errorMessage } from '@core/errors/errorMessage';

export function PaymentScheduleLines({
  schedule,
}: {
  schedule: PaymentSchedule;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const client = useQueryClient();
  const queryKey = ['payment-schedule-lines', company, schedule.name];
  const query = useQuery({
    queryKey,
    enabled: schedule.recId > 0,
    queryFn: async ({ signal }) =>
      (await api.list(signal)).filter((line) => line.name === schedule.name),
  });
  const canCreate = usePermission(PERMISSIONS.PAYMENT_SCHEDULE_CREATE).hasPermission;
  const canEdit = usePermission(PERMISSIONS.PAYMENT_SCHEDULE_EDIT).hasPermission;
  const canDelete = usePermission(PERMISSIONS.PAYMENT_SCHEDULE_DELETE).hasPermission;
  const grid = React.useRef<DataGridHandle>(null);
  const [selectedIds, setSelectedIds] = React.useState<(string | number)[]>([]);
  const [deleting, setDeleting] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const rows = query.data ?? [];
  const columns: ColumnDef<PaymentScheduleLine>[] = [
    {
      field: 'qty',
      headerName: 'paymentSchedules.numberOfPeriods',
      type: 'number',
      width: 130,
      editable: canEdit,
    },
    {
      field: 'percentAmount',
      headerName: 'paymentSchedules.percentOrAmount',
      type: 'singleSelect',
      width: 150,
      editable: canEdit,
      valueOptions: [
        { value: 0, label: t('paymentSchedules.percent') },
        { value: 1, label: t('paymentSchedules.amount') },
      ],
    },
    {
      field: 'value',
      headerName: 'paymentSchedules.value',
      type: 'number',
      width: 140,
      editable: canEdit,
    },
    {
      field: 'mcrShipping',
      headerName: 'paymentSchedules.shipping',
      type: 'singleSelect',
      width: 120,
      editable: canEdit,
      valueOptions: [
        { value: 0, label: t('common.no') },
        { value: 1, label: t('common.yes') },
      ],
    },
    {
      field: 'cfmPrepayment',
      headerName: 'paymentSchedules.prepayment',
      type: 'singleSelect',
      width: 120,
      editable: canEdit,
      valueOptions: [
        { value: 0, label: t('common.no') },
        { value: 1, label: t('common.yes') },
      ],
    },
  ];
  const newLine = (): PaymentScheduleLine => ({
    id: `new-${crypto.randomUUID()}`,
    recId: 0,
    name: schedule.name,
    lineNum: Math.max(0, ...rows.map((line) => line.lineNum)) + 1,
    qty: 0,
    percentAmount: 0,
    value: 0,
    mcrShipping: 0,
    cfmPrepayment: 0,
  });
  const save = async (partial: Partial<PaymentScheduleLine>, isNew: boolean) => {
    if (isNew ? !canCreate : !canEdit) throw new Error(t('errors.accessDenied'));
    const row = { ...newLine(), ...partial, name: schedule.name };
    if (!Number.isInteger(Number(row.qty)) || !Number.isFinite(Number(row.value)))
      throw new Error(t('validation.invalidNumber'));
    const saved = await (isNew ? api.create(row) : api.update(row));
    await client.cancelQueries({ queryKey });
    client.setQueryData<PaymentScheduleLine[]>(queryKey, (current = []) =>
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
      client.setQueryData<PaymentScheduleLine[]>(queryKey, (current = []) =>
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
  if (!schedule.recId) return <Alert severity="info">{t('paymentSchedules.saveFirst')}</Alert>;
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
        height={194}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        storageKey="payment-schedules.lines"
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
        message={t('paymentSchedules.confirmDeleteLine')}
        confirmLabel={t('actions.remove')}
      />
    </>
  );
}
