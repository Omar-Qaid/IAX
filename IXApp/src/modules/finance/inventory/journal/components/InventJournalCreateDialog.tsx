import React, { useState } from 'react';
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
import { useQuery } from '@tanstack/react-query';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { inventJournalApi, type InventJournal } from '../api/inventJournalApi';
import type { InventJournalKind } from './inventJournalKinds';

interface Header {
  journalNameId: string;
  description: string;
  inventSiteId: string;
  inventLocationId: string;
}
const empty: Header = {
  journalNameId: '',
  description: '',
  inventSiteId: '',
  inventLocationId: '',
};

/**
 * D365 "Create" dialog of an inventory journal: the journal name decides the journal type and
 * its defaults; the site and warehouse become the default inventory dimensions of the lines.
 * Only the names of the page's journal type are offered.
 */
export function InventJournalCreateDialog({
  kind,
  open,
  onClose,
  onCreated,
}: {
  kind: InventJournalKind;
  open: boolean;
  onClose: () => void;
  onCreated: (journal: InventJournal) => void;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const label = (key: string, fallback: string) =>
    t(`inventJournalTransMovement.fields.${key}`, fallback);
  const [header, setHeader] = useState<Header>(empty);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const lookups = useQuery({
    queryKey: ['inventory', 'journal', 'create-lookups'],
    queryFn: ({ signal }) => inventJournalApi.lookups(signal),
    enabled: open,
  });
  // D365: a new journal defaults its name from the inventory parameters.
  const defaultName = lookups.data?.defaultJournalNames?.[kind.parameterKey] ?? '';
  const journalNames = lookups.data?.journalNames.filter(
    (x) => x.journalType == null || x.journalType === kind.journalType
  );
  const effective: Header = { ...header, journalNameId: header.journalNameId || defaultName };
  const set = (field: keyof Header) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setHeader((current) => ({ ...current, [field]: event.target.value }));
  const close = () => {
    setHeader(empty);
    setError('');
    onClose();
  };
  const create = async () => {
    if (!effective.journalNameId) {
      setError(t('validation.required', { field: label('name', 'Name') }));
      return;
    }
    setSaving(true);
    setError('');
    try {
      const journal = await inventJournalApi.create(effective);
      setHeader(empty);
      onCreated(journal);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setSaving(false);
    }
  };
  const select = (
    field: keyof Header,
    text: string,
    rows: Array<{ code: string; description: string }> | undefined,
    required = false
  ) => (
    <TextField
      select
      size="small"
      fullWidth
      required={required}
      label={text}
      value={effective[field]}
      onChange={set(field)}
      slotProps={{ htmlInput: { 'aria-label': text } }}
    >
      <MenuItem value="">&nbsp;</MenuItem>
      {(rows ?? []).map((row) => (
        <MenuItem key={row.code} value={row.code}>
          {row.description ? `${row.code} - ${row.description}` : row.code}
        </MenuItem>
      ))}
    </TextField>
  );
  return (
    <Dialog open={open} onClose={saving ? undefined : close} maxWidth="xs" fullWidth>
      <DialogTitle>{t(`${kind.listKey}.newJournal`, kind.newJournalTitle)}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          {lookups.error instanceof Error && (
            <Alert severity="error">{lookups.error.message}</Alert>
          )}
          {select('journalNameId', label('name', 'Name'), journalNames, true)}
          <TextField
            size="small"
            fullWidth
            label={label('description', 'Description')}
            value={header.description}
            onChange={set('description')}
          />
          {select('inventSiteId', label('site', 'Site'), lookups.data?.sites)}
          {select('inventLocationId', label('warehouse', 'Warehouse'), lookups.data?.warehouses)}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={close} disabled={saving}>
          {t('actions.cancel', 'Cancel')}
        </Button>
        <Button variant="contained" onClick={() => void create()} disabled={saving}>
          {t('actions.create', 'Create')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
