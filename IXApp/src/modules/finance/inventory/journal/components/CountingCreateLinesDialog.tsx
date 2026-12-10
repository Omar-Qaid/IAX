import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { inventJournalApi, type InventJournalLookups } from '../api/inventJournalApi';
import { errorMessage } from '@core/errors/errorMessage';

/**
 * D365 counting journal > Create lines > On-hand: one line per item with on-hand in the chosen
 * site and warehouse, with the on-hand quantity as the expected count.
 */
export function CountingCreateLinesDialog({
  open,
  journalId,
  siteId,
  warehouseId,
  lookups,
  onClose,
  onCreated,
}: {
  open: boolean;
  journalId: string;
  siteId: string;
  warehouseId: string;
  lookups: InventJournalLookups | undefined;
  onClose: () => void;
  onCreated: (message: string) => void;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const [site, setSite] = useState(siteId);
  const [warehouse, setWarehouse] = useState(warehouseId);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  useEffect(() => {
    if (!open) return;
    setSite(siteId);
    setWarehouse(warehouseId);
    setError('');
  }, [open, journalId, siteId, warehouseId]);

  const label = (key: string, fallback: string) =>
    t(`inventJournalTransMovement.fields.${key}`, fallback);
  const create = async () => {
    if (pending.current) return;
    if (!site || !warehouse) {
      setError(t('inventJournalCount.selectWarehouse', 'Select a site and a warehouse.'));
      return;
    }
    pending.current = true;
    setSaving(true);
    setError('');
    try {
      const result = await inventJournalApi.createCountingLines(journalId, site, warehouse);
      onCreated(
        [
          t('inventJournalCount.messages.linesCreated', '{{count}} lines created.', {
            count: result.linesCreated,
          }),
          ...result.problems,
        ].join(' ')
      );
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };
  const select = (
    text: string,
    value: string,
    onChange: (value: string) => void,
    rows: Array<{ code: string; description: string }> | undefined
  ) => (
    <TextField
      select
      disabled={saving}
      required
      size="small"
      fullWidth
      label={text}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      slotProps={{ htmlInput: { 'aria-label': text } }}
    >
      {(rows ?? []).map((row) => (
        <MenuItem key={row.code} value={row.code}>
          {row.description ? `${row.code} - ${row.description}` : row.code}
        </MenuItem>
      ))}
    </TextField>
  );

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{t('inventJournalCount.createLinesTitle', 'On-hand')}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          {select(label('site', 'Site'), site, setSite, lookups?.sites)}
          {select(label('warehouse', 'Warehouse'), warehouse, setWarehouse, lookups?.warehouses)}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          {t('actions.cancel', 'Cancel')}
        </Button>
        <Button variant="contained" onClick={() => void create()} disabled={saving}>
          {t('common.ok', 'OK')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
