import React from 'react';
import { Box, Button, TextField } from '@mui/material';
import { AppActionDrawer } from '@shared/components/dialogs/AppActionDrawer';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import type { InventClosingRecord } from '../api/inventClosingApi';

/** D365 InventCostStatus: None 0, Finished 1, Running 2, Error 3. */
const RUNNING = 2;
const ERROR = 3;

/**
 * D365 Closing and adjustment > Details > Progress details: the stage and state of one run. Basic
 * inventory close runs in one step, so it has no calculation tasks or helper bundles to list.
 */
export function InventClosingProgressDrawer({
  closing,
  onClose,
}: {
  closing: InventClosingRecord | null;
  onClose: () => void;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const label = (key: string, fallback: string) => t(`inventClosing.progress.${key}`, fallback);
  const running = closing?.inventCostStatus === RUNNING;
  const stage = running ? label('stageRunning', 'Running') : label('stageEnded', 'Ended');
  const state = running
    ? label('stateRunning', 'In progress')
    : closing?.inventCostStatus === ERROR
      ? label('stateError', 'Error')
      : label('stateCompleted', 'Completed');
  const field = (name: string, text: string, value: string) => (
    <TextField
      key={name}
      variant="standard"
      size="small"
      label={text}
      value={value}
      slotProps={{ htmlInput: { readOnly: true }, inputLabel: { shrink: true } }}
    />
  );
  return (
    <AppActionDrawer
      open={Boolean(closing)}
      onClose={onClose}
      title={label('title', 'Progress details')}
      viewLabel={t('common.standardView', 'Standard view')}
      actions={
        <Button variant="contained" onClick={onClose}>
          {t('actions.close', 'Close')}
        </Button>
      }
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2 }}>
        {field('voucher', t('inventClosing.fields.voucher', 'Voucher'), closing?.voucher ?? '')}
        {field('stage', label('stage', 'Stage'), stage)}
        {field('state', label('state', 'State'), state)}
        {field(
          'runNum',
          t('inventClosing.fields.runNumber', 'Run number'),
          String(closing?.runNum ?? '')
        )}
        {field('item', t('inventClosing.fields.item', 'Item number'), closing?.scopeItemId ?? '')}
      </Box>
    </AppActionDrawer>
  );
}
