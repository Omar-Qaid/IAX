import React from 'react';
import { Box } from '@mui/material';
import { DataGridLookupField } from './DataGridLookupField';
import { LookupField } from './LookupField';
import type { LookupFieldProps } from './types';

/** Where a shared master-data lookup is placed: a grid cell editor or a form field. */
export type LookupPlacement = 'cell' | 'form';

const cellSx = { width: '100%', minWidth: 0, height: 28, display: 'flex', alignItems: 'center' };

/**
 * Renders a master-data lookup the way the sales order does: `DataGridLookupField` in grid cells,
 * a searchable select `LookupField` in forms. Shared lookups (site, warehouse, unit, ledger account)
 * build on it so every page shows them the same.
 */
export function DimensionLookupHost({
  placement = 'cell',
  ...props
}: Omit<LookupFieldProps, 'displayMode'> & { placement?: LookupPlacement }): React.ReactElement {
  return placement === 'form' ? (
    <Box sx={{ minWidth: 0 }}>
      <LookupField {...props} displayMode="select" />
    </Box>
  ) : (
    <Box sx={cellSx}>
      <DataGridLookupField {...props} />
    </Box>
  );
}
