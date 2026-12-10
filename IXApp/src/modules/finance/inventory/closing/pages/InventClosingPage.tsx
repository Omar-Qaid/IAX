import React, { useMemo, useRef, useState } from 'react';
import { Box, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SimpleListPage, type EnterpriseListConfig } from '@patterns/simple-list/SimpleListPage';
import { ListInfoValue } from '@patterns/simple-list/ListInfoValue';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { FormDialog } from '@shared/components/dialogs/FormDialog';
import { ConfirmationDialog } from '@shared/components/dialogs/ConfirmationDialog';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useNotifications } from '@shared/hooks/useNotifications';
import { inventClosingApi, type InventClosingRecord } from '../api/inventClosingApi';
import { todayIsoDate } from '@core/utilities/dateUtils';
import { errorMessage } from '@core/errors/errorMessage';

type RunKind = 'close' | 'recalculate';
type ActiveFilter = 'active' | 'all';

interface ClosingRow extends InventClosingRecord {
  id: string;
  typeLabel: string;
  ok: boolean;
}

/** D365 InventCostStatus::Finished. */
const FINISHED = 1;
/** D365 InventAdjustmentType::Closing. */
const CLOSING = 2;

/**
 * D365 Inventory management > Periodic tasks > Closing and adjustment (InventClosing).
 * Inventory close settles issues against receipts up to a date and posts the cost adjustments;
 * recalculation adjusts costs without closing; Reverse cancels a run.
 */
export function InventClosingPage(): React.ReactElement {
  const { t } = useAppTranslation();
  const queryClient = useQueryClient();
  const company = useCompanyStore((state) => state.currentCompany);
  const { notifySuccess, notifyError } = useNotifications();
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('active');
  const [run, setRun] = useState<{ kind: RunKind; cutoff: string } | null>(null);
  const [working, setWorking] = useState(false);
  const pending = useRef(false);
  const [reversing, setReversing] = useState<ClosingRow | null>(null);
  const closings = useQuery({
    queryKey: ['inventory', 'closings', company],
    queryFn: ({ signal }) => inventClosingApi.list(signal),
  });

  const label = (key: string, fallback: string) => t(`inventClosing.fields.${key}`, fallback);
  const rows = useMemo<ClosingRow[]>(
    () =>
      (closings.data ?? [])
        .map((x) => ({
          ...x,
          id: String(x.recId),
          typeLabel: x.cancelClosing
            ? t('inventClosing.type.cancellation', 'Cancellation')
            : x.runRecalculation
              ? t('inventClosing.type.recalculation', 'Recalculation')
              : x.adjustmentType === CLOSING
                ? t('inventClosing.type.closing', 'Closing')
                : t('inventClosing.type.adjustment', 'Adjustment'),
          // A reversed run no longer counts.
          active: x.active && !x.cancellation,
          ok: x.inventCostStatus === FINISHED,
        }))
        .filter((x) => activeFilter === 'all' || x.active),
    [activeFilter, closings.data, t]
  );

  const columns = useMemo<ColumnDef<ClosingRow>[]>(
    () => [
      { field: 'active', headerName: label('active', 'Active'), width: 85, type: 'boolean' },
      { field: 'transDate', headerName: label('date', 'Date'), width: 135, type: 'date' },
      { field: 'voucher', headerName: label('voucher', 'Voucher'), width: 85 },
      { field: 'typeLabel', headerName: label('type', 'Type'), width: 185 },
      { field: 'executed', headerName: label('executed', 'Executed'), width: 135, type: 'date' },
      {
        field: 'cancellation',
        headerName: label('reverse', 'Reverse'),
        width: 85,
        type: 'boolean',
      },
      { field: 'ok', headerName: label('ok', 'OK'), width: 30, type: 'boolean' },
    ],
    // label only reads t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t]
  );

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['inventory', 'closings'] });
  const execute = async (action: () => Promise<unknown>, done: string) => {
    if (pending.current) return;
    pending.current = true;
    setWorking(true);
    try {
      await action();
      notifySuccess(done);
    } catch (error) {
      notifyError(errorMessage(error));
    } finally {
      try {
        await refresh();
      } finally {
        pending.current = false;
        setWorking(false);
      }
    }
  };
  const startRun = (kind: RunKind) =>
    setRun({ kind, cutoff: todayIsoDate() });
  const submitRun = () => {
    if (!run) return;
    const { kind, cutoff } = run;
    setRun(null);
    void execute(
      () =>
        kind === 'close' ? inventClosingApi.close(cutoff) : inventClosingApi.recalculate(cutoff),
      kind === 'close'
        ? t('inventClosing.messages.closed', 'Inventory close completed.')
        : t('inventClosing.messages.recalculated', 'Inventory recalculation completed.')
    );
  };

  const config: EnterpriseListConfig<ClosingRow> = {
    readOnly: true,
    titleIsView: true,
    showSearchCommand: true,
    recordTableName: 'InventClosing',
    getAuditRecordId: (row) => row.recId,
    contextLabel: t('inventClosing.title', 'Closing and adjustment'),
    searchFields: [
      { field: 'voucher', label: label('voucher', 'Voucher') },
      { field: 'typeLabel', label: label('type', 'Type') },
    ],
    getCommands: (row) => [
      {
        id: 'closeProcedure',
        label: t('inventClosing.commands.closeProcedure', 'Close procedure'),
        groups: [
          {
            id: 'close',
            label: t('inventClosing.commands.closeProcedure', 'Close procedure'),
            actions: [
              {
                id: 'closeInventory',
                label: t('inventClosing.commands.close', 'Close inventory'),
                disabled: working,
                onClick: () => startRun('close'),
              },
            ],
          },
        ],
      },
      {
        id: 'preClosing',
        label: t('inventClosing.commands.preClosing', 'Pre-closing'),
        disabled: true,
      },
      {
        id: 'calculation',
        label: t('inventClosing.commands.calculation', 'Calculation'),
        groups: [
          {
            id: 'calculation',
            label: t('inventClosing.commands.calculation', 'Calculation'),
            actions: [
              {
                id: 'recalculation',
                label: t('inventClosing.commands.recalculation', 'Recalculation'),
                disabled: working,
                onClick: () => startRun('recalculate'),
              },
            ],
          },
        ],
      },
      {
        id: 'reverse',
        label: t('inventClosing.commands.reverse', 'Reverse'),
        permission: PERMISSIONS.INVENTORY_TRANSACTION_EDIT,
        requiresSelection: true,
        disabled: !row || row.cancellation || row.cancelClosing || working,
        // Reversing a run cancels its cost adjustments: confirm first.
        onClick: () => row && setReversing(row),
      },
      {
        id: 'adjustment',
        label: t('inventClosing.commands.adjustment', 'Adjustment'),
        disabled: true,
      },
      {
        id: 'recalculationShortcut',
        label: t('inventClosing.commands.recalculation', 'Recalculation'),
        permission: PERMISSIONS.INVENTORY_TRANSACTION_EDIT,
        disabled: working,
        onClick: () => startRun('recalculate'),
      },
      { id: 'details', label: t('inventClosing.commands.details', 'Details'), disabled: true },
    ],
    relatedInformation: {
      sections: (row) => [
        {
          id: 'general',
          label: t('common.general', 'General'),
          defaultExpanded: true,
          content: (
            <ListInfoValue
              value={
                row
                  ? [
                      `${label('voucher', 'Voucher')}: ${row.voucher}`,
                      `${label('runNumber', 'Run number')}: ${row.runNum}`,
                      row.scopeItemId ? `${label('item', 'Item number')}: ${row.scopeItemId}` : '',
                    ]
                      .filter(Boolean)
                      .join('\n')
                  : ''
              }
              empty={t('inventClosing.selectRun', 'Select a closing.')}
            />
          ),
        },
        {
          id: 'note',
          label: label('note', 'Note'),
          content: (
            <ListInfoValue value={row?.notes ?? ''} empty={t('inventClosing.noNote', 'No note.')} />
          ),
        },
      ],
    },
  };

  return (
    <SimpleListPage
      title={t('inventClosing.title', 'Closing and adjustment')}
      enterpriseConfig={config}
      dataSource={{ type: 'controlled', rows }}
      columns={columns}
      loading={closings.isLoading}
      error={closings.error instanceof Error ? closings.error.message : null}
      onRetry={() => closings.refetch()}
      filterBar={
        <Box sx={{ mx: { xs: 1, sm: 2.5 }, mb: 1 }}>
          <TextField
            select
            size="small"
            value={activeFilter}
            onChange={(event) => setActiveFilter(event.target.value as ActiveFilter)}
            slotProps={{ htmlInput: { 'aria-label': label('active', 'Active') } }}
            sx={{ width: 135 }}
          >
            <MenuItem value="active">{label('active', 'Active')}</MenuItem>
            <MenuItem value="all">{t('inventClosing.all', 'All')}</MenuItem>
          </TextField>
        </Box>
      }
      dataGridProps={{ storageKey: 'inventory.closing' }}
      dialogs={
        <>
          <ConfirmationDialog
            open={Boolean(reversing)}
            loading={working}
            onClose={() => setReversing(null)}
            onConfirm={() => {
              const target = reversing;
              setReversing(null);
              if (target)
                void execute(
                  () => inventClosingApi.cancel(target.recId),
                  t('inventClosing.messages.reversed', 'Inventory cost run cancelled.')
                );
            }}
            message={t('inventClosing.confirmReverse', {
              defaultValue: 'Reverse run {{voucher}}? Its cost adjustments are cancelled.',
              voucher: reversing?.voucher ?? '',
            })}
            confirmLabel={t('inventClosing.commands.reverse', 'Reverse')}
          />
          <FormDialog
            open={Boolean(run)}
            onClose={() => setRun(null)}
            title={
              run?.kind === 'close'
                ? t('inventClosing.commands.close', 'Close inventory')
                : t('inventClosing.commands.recalculation', 'Recalculation')
            }
            onSubmit={submitRun}
            submitLabel={t('common.ok', 'OK')}
            cancelLabel={t('actions.cancel', 'Cancel')}
            submitDisabled={!run?.cutoff}
            maxWidth="xs"
            fullWidth
          >
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                type="date"
                size="small"
                label={label('date', 'Date')}
                value={run?.cutoff ?? ''}
                onChange={(event) =>
                  setRun((current) => current && { ...current, cutoff: event.target.value })
                }
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <Typography variant="caption" color="text.secondary">
                {run?.kind === 'close'
                  ? t(
                      'inventClosing.closeHelp',
                      'Issues up to this date are settled against receipts and their cost is adjusted. The period is then closed for inventory.'
                    )
                  : t(
                      'inventClosing.recalculationHelp',
                      'Issue costs up to this date are adjusted to the current running average. The period stays open.'
                    )}
              </Typography>
            </Stack>
          </FormDialog>
        </>
      }
    />
  );
}
