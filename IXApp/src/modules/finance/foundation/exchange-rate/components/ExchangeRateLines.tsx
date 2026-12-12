import React from 'react';
import { Alert, Button, CircularProgress, Stack, TextField } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { usePermission } from '@core/permissions/usePermission';
import { PERMISSIONS } from '@core/permissions/permissions';
import { errorMessage } from '@core/errors/errorMessage';
import { TabularDetailPanel } from '@patterns/list-details/TabularDetailPanel';
import { ConfirmationDialog } from '@shared/components/dialogs/ConfirmationDialog';
import type { ColumnDef, DataGridHandle } from '@shared/components/data-grid/types';
import { PageEditSessionContext } from '@shared/components/data-grid/PageEditSession';
import {
  exchangeRateApi as api,
  type ExchangeRate,
  type ExchangeRatePair,
} from '../api/exchangeRateApi';

export function ExchangeRateLines({ pair }: { pair: ExchangeRatePair }) {
  const { t } = useAppTranslation();
  const session = React.useContext(PageEditSessionContext);
  const company = useCompanyStore((state) => state.currentCompany);
  const client = useQueryClient();
  const canManage = usePermission(PERMISSIONS.CURRENCY_MANAGE).hasPermission;
  const queryKey = ['foundation', 'exchange-rates', company, pair.recId];
  const query = useQuery({
    queryKey,
    enabled: pair.recId > 0,
    queryFn: async ({ signal }) =>
      (await api.list(signal)).filter((rate) => rate.exchangeRateCurrencyPair === pair.recId),
  });
  const grid = React.useRef<DataGridHandle>(null);
  const [selectedIds, setSelectedIds] = React.useState<(string | number)[]>([]);
  const [fromDate, setFromDate] = React.useState('');
  const [toDate, setToDate] = React.useState('');
  const [deleting, setDeleting] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const rows = query.data ?? [];
  const columns: ColumnDef<ExchangeRate>[] = [
    {
      field: 'validFrom',
      headerName: 'exchangeRates.fields.startDate',
      type: 'date',
      width: 185,
      editable: canManage,
    },
    {
      field: 'validTo',
      headerName: 'exchangeRates.fields.endDate',
      type: 'date',
      width: 185,
      editable: canManage,
    },
    {
      field: 'exchangeRateValue',
      headerName: 'exchangeRates.fields.exchangeRate',
      type: 'number',
      width: 115,
      editable: canManage,
    },
    {
      field: 'exchangeValue',
      headerName: 'exchangeRates.fields.exchangeValue',
      minWidth: 300,
      flex: 1,
      valueGetter: ({ row }) =>
        `${row.exchangeRateValue} ${pair.toCurrencyCode} / ${pair.exchangeRateDisplayFactor || 1} ${pair.fromCurrencyCode}`,
    },
  ];
  const newLine = (): ExchangeRate => ({
    id: `new-${crypto.randomUUID()}`,
    recId: 0,
    exchangeRateCurrencyPair: pair.recId,
    exchangeRateValue: 1,
    validFrom: new Date().toLocaleDateString('en-CA'),
    validTo: '',
  });
  const save = async (partial: Partial<ExchangeRate>, isNew: boolean) => {
    if (!canManage) throw new Error(t('errors.accessDenied'));
    const existing = rows.find((row) => row.id === partial.id);
    const row = {
      ...newLine(),
      ...existing,
      ...partial,
      exchangeRateCurrencyPair: pair.recId,
      exchangeRateValue: Number(partial.exchangeRateValue ?? existing?.exchangeRateValue ?? 1),
    };
    if (!Number.isFinite(row.exchangeRateValue) || row.exchangeRateValue <= 0)
      throw new Error(t('exchangeRates.validation.positiveRate'));
    if (!row.validFrom || (row.validTo && row.validTo.slice(0, 10) < row.validFrom.slice(0, 10)))
      throw new Error(t('exchangeRates.validation.dateRange'));
    const saved = await (isNew ? api.create(row) : api.update(row));
    await client.cancelQueries({ queryKey });
    client.setQueryData<ExchangeRate[]>(queryKey, (current = []) =>
      isNew
        ? [...current, saved]
        : current.map((rate) => (rate.recId === saved.recId ? saved : rate))
    );
  };
  const remove = async () => {
    const row = rows.find((rate) => selectedIds.includes(rate.id));
    if (!row || !canManage || busy) return;
    setBusy(true);
    setError('');
    try {
      await api.delete(row);
      await client.cancelQueries({ queryKey });
      client.setQueryData<ExchangeRate[]>(queryKey, (current = []) =>
        current.filter((rate) => rate.recId !== row.recId)
      );
      setSelectedIds([]);
      setDeleting(false);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  };
  if (!pair.recId) return <Alert severity="info">{t('exchangeRates.savePairFirst')}</Alert>;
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
  const invalidRange = Boolean(fromDate && toDate && fromDate > toDate);
  return (
    <>
      {error && <Alert severity="error">{error}</Alert>}
      <TabularDetailPanel
        rows={
          invalidRange
            ? []
            : rows.filter(
                (rate) =>
                  (!fromDate ||
                    !rate.validTo ||
                    rate.validTo.startsWith('0001-01-01') ||
                    rate.validTo.slice(0, 10) >= fromDate) &&
                  (!toDate || rate.validFrom.slice(0, 10) <= toDate)
              )
        }
        columns={columns}
        gridRef={grid}
        masterForm
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        storageKey="foundation.exchange-rates.lines"
        addLabel={t('actions.add')}
        removeLabel={t('actions.remove')}
        disabled={busy}
        onNewRow={newLine}
        onRowSave={save}
        onAdd={canManage ? () => grid.current?.startAddRow() : undefined}
        onRemove={canManage ? () => setDeleting(true) : undefined}
        filterContent={
          <Stack direction="row" spacing={1}>
            <TextField
              type="date"
              disabled={session?.editing}
              label={t('exchangeRates.fields.fromDate')}
              value={fromDate}
              onChange={(event) => {
                setFromDate(event.target.value);
                setSelectedIds([]);
              }}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              type="date"
              disabled={session?.editing}
              label={t('exchangeRates.fields.toDate')}
              value={toDate}
              onChange={(event) => {
                setToDate(event.target.value);
                setSelectedIds([]);
              }}
              error={invalidRange}
              helperText={invalidRange ? t('exchangeRates.validation.dateRange') : undefined}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Stack>
        }
      />
      <ConfirmationDialog
        open={deleting}
        loading={busy}
        onClose={() => setDeleting(false)}
        onConfirm={() => void remove()}
        message={t('exchangeRates.confirmDeleteRate')}
        confirmLabel={t('actions.remove')}
      />
    </>
  );
}
