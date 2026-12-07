import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Drawer,
  FormControlLabel,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import { useAppTranslation } from '@core/localization/useAppTranslation';

/** Inventory dimensions an inquiry can display (InventDim fields in the basic scope). */
export type InventDisplayDimension =
  'site' | 'warehouse' | 'location' | 'status' | 'licensePlate' | 'batch' | 'serial';

export interface InventDimensionsDisplay {
  dimensions: InventDisplayDimension[];
  /** On-hand only: show rows whose quantities are all zero. */
  closedTransactions?: boolean;
}

const STORAGE_DIMENSIONS: InventDisplayDimension[] = [
  'site',
  'warehouse',
  'location',
  'status',
  'licensePlate',
];
const TRACKING_DIMENSIONS: InventDisplayDimension[] = ['batch', 'serial'];
const PRODUCT_DIMENSIONS = ['configuration', 'size', 'color', 'style', 'version'] as const;

/** Reads a saved dimension setup, as D365 keeps it per user when "Save setup" is on. */
export function loadDimensionsDisplay(
  storageKey: string,
  fallback: InventDimensionsDisplay
): InventDimensionsDisplay {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return fallback;
    const parsed: unknown = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object') return fallback;
    const candidate = parsed as Partial<InventDimensionsDisplay>;
    if (!Array.isArray(candidate.dimensions)) return fallback;
    const allowed = [...STORAGE_DIMENSIONS, ...TRACKING_DIMENSIONS];
    return {
      ...fallback,
      dimensions: [...new Set(candidate.dimensions.filter(d => allowed.includes(d)))],
      closedTransactions: typeof candidate.closedTransactions === 'boolean'
        ? candidate.closedTransactions : fallback.closedTransactions,
    };
  } catch {
    return fallback;
  }
}

/**
 * D365 "Dimensions display" (InventDimParmFixed): which inventory dimensions an inquiry shows.
 * The inquiry sums over every dimension that is not displayed. Product dimensions are listed as
 * D365 lists them; the basic scope has no product variants, so they cannot be chosen.
 */
export function InventDimensionsDisplayDialog({
  open,
  value,
  storageKey,
  showTransactions = false,
  available,
  onClose,
  onApply,
}: {
  open: boolean;
  value: InventDimensionsDisplay;
  storageKey: string;
  /** Show the Transactions group (item number, closed transactions), as the on-hand list does. */
  showTransactions?: boolean;
  /** Dimensions the inquiry can show; the others are listed but cannot be chosen. Default: all. */
  available?: InventDisplayDimension[];
  onClose: () => void;
  onApply: (value: InventDimensionsDisplay) => void;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const [draft, setDraft] = useState(value);
  const [saveSetup, setSaveSetup] = useState(false);
  useEffect(() => {
    if (open) setDraft(value);
  }, [open, value]);

  const label = (key: string, fallback: string) => t(`inventDimensionsDisplay.${key}`, fallback);
  const dimensionLabels: Record<InventDisplayDimension, string> = {
    site: label('site', 'Site'),
    warehouse: label('warehouse', 'Warehouse'),
    location: label('location', 'Location'),
    status: label('inventoryStatus', 'Inventory status'),
    licensePlate: label('licensePlate', 'License plate'),
    batch: label('batchNumber', 'Batch number'),
    serial: label('serialNumber', 'Serial number'),
  };
  const productLabels: Record<(typeof PRODUCT_DIMENSIONS)[number], string> = {
    configuration: label('configuration', 'Configuration'),
    size: label('size', 'Size'),
    color: label('color', 'Color'),
    style: label('style', 'Style'),
    version: label('version', 'Version'),
  };
  const toggle = (dimension: InventDisplayDimension) =>
    setDraft((current) => ({
      ...current,
      dimensions: current.dimensions.includes(dimension)
        ? current.dimensions.filter((x) => x !== dimension)
        : [...current.dimensions, dimension],
    }));
  const choice = (dimension: InventDisplayDimension) =>
    box(
      dimension,
      dimensionLabels[dimension],
      draft.dimensions.includes(dimension),
      !available || available.includes(dimension) ? () => toggle(dimension) : undefined
    );
  function box(key: string, text: string, checked: boolean, onChange?: () => void) {
    return (
      <FormControlLabel
        key={key}
        disabled={!onChange}
        control={<Checkbox size="small" checked={checked} onChange={onChange} />}
        label={<Typography sx={{ fontSize: '0.78rem' }}>{text}</Typography>}
        sx={{ m: 0, height: 24 }}
      />
    );
  }
  const group = (title: string, children: React.ReactNode) => (
    <Stack spacing={0.25}>
      <Typography sx={{ fontSize: '0.68rem', fontWeight: 600, textTransform: 'uppercase' }}>
        {title}
      </Typography>
      {children}
    </Stack>
  );
  const apply = () => {
    if (saveSetup) localStorage.setItem(storageKey, JSON.stringify(draft));
    onApply(draft);
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{ paper: { sx: { width: 250, p: 2, display: 'flex' } } }}
    >
      <Typography sx={{ fontSize: '0.75rem' }}>
        {t('common.standardView', 'Standard view')}
      </Typography>
      <Typography component="h2" sx={{ fontSize: '1.05rem', fontWeight: 600, mb: 2 }}>
        {label('title', 'Dimensions display')}
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 1, rowGap: 2 }}>
        {group(
          label('productDimensions', 'Product dimensions'),
          PRODUCT_DIMENSIONS.map((x) => box(x, productLabels[x], false))
        )}
        <Stack spacing={2}>
          {group(
            label('trackingDimensions', 'Tracking dimensions'),
            TRACKING_DIMENSIONS.map(choice)
          )}
        </Stack>
        {group(label('storageDimensions', 'Storage dimensions'), STORAGE_DIMENSIONS.map(choice))}
        {showTransactions &&
          group(label('transactions', 'Transactions'), [
            box('itemNumber', label('itemNumber', 'Item number'), true),
            box(
              'closedTransactions',
              label('closedTransactions', 'Closed transactions'),
              Boolean(draft.closedTransactions),
              () =>
                setDraft((current) => ({
                  ...current,
                  closedTransactions: !current.closedTransactions,
                }))
            ),
          ])}
      </Box>
      <Typography sx={{ fontSize: '0.7rem', mt: 3 }}>{label('saveSetup', 'Save setup')}</Typography>
      <FormControlLabel
        control={
          <Switch
            size="small"
            checked={saveSetup}
            onChange={(event) => setSaveSetup(event.target.checked)}
          />
        }
        label={
          <Typography sx={{ fontSize: '0.78rem' }}>
            {saveSetup ? t('common.yes', 'Yes') : t('common.no', 'No')}
          </Typography>
        }
        sx={{ m: 0 }}
      />
      <Stack direction="row" spacing={1} sx={{ mt: 'auto', justifyContent: 'flex-end' }}>
        <Button variant="contained" size="small" onClick={apply}>
          {t('common.ok', 'OK')}
        </Button>
        <Button variant="outlined" size="small" onClick={onClose}>
          {t('actions.cancel', 'Cancel')}
        </Button>
      </Stack>
    </Drawer>
  );
}
