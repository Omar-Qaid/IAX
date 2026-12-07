import React from 'react';
import { Box } from '@mui/material';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { DataGridLookupField } from '@shared/components/lookups/DataGridLookupField';
import { useSiteWarehouseOptions } from './siteWarehouseLookupApi';

const cellSx = { width: '100%', minWidth: 0, height: 28, display: 'flex', alignItems: 'center' };

/**
 * D365 Site lookup of a document line, as the sales order lines use it: searchable list of the
 * company's sites. When the site changes, the caller clears a warehouse of another site
 * (`warehouseInSite`).
 */
export function SiteLookupField({
  value,
  onChange,
  disabled,
  label,
}: {
  value: string | null | undefined;
  onChange: (siteId: string) => void;
  disabled?: boolean;
  label?: string;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const options = useSiteWarehouseOptions();
  return (
    <Box sx={cellSx}>
      <DataGridLookupField
        name="site"
        label={label ?? t('siteWarehouseLookup.site', 'Site')}
        value={String(value ?? '')}
        options={options.data?.sites ?? []}
        searchable
        lazyLoading={false}
        disabled={disabled || options.isLoading}
        onChange={(next) => onChange(String(next ?? ''))}
      />
    </Box>
  );
}

/**
 * D365 Warehouse lookup of a document line, as the sales order lines use it: the warehouses of the
 * line's site (all of them when no site is set). Picking a warehouse also reports its site, so the
 * caller can fill or correct the line's site.
 */
export function WarehouseLookupField({
  value,
  siteId,
  onChange,
  disabled,
  label,
}: {
  value: string | null | undefined;
  /** The line's site: only its warehouses are offered. */
  siteId?: string | null;
  onChange: (warehouseId: string, warehouseSiteId: string) => void;
  disabled?: boolean;
  label?: string;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const options = useSiteWarehouseOptions();
  const warehouses = (options.data?.warehouses ?? []).filter(
    (warehouse) => !siteId || warehouse.siteId === siteId
  );
  return (
    <Box sx={cellSx}>
      <DataGridLookupField
        name="warehouse"
        label={label ?? t('siteWarehouseLookup.warehouse', 'Warehouse')}
        value={String(value ?? '')}
        options={warehouses}
        searchable
        lazyLoading={false}
        disabled={disabled || options.isLoading}
        onChange={(next) => {
          const id = String(next ?? '');
          onChange(id, options.data?.warehouses.find((x) => x.id === id)?.siteId ?? '');
        }}
      />
    </Box>
  );
}
