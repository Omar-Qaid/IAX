import React from 'react';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import {
  DimensionLookupHost,
  type LookupPlacement,
} from '@shared/components/lookups/DimensionLookupHost';
import { useSiteWarehouseOptions } from './siteWarehouseLookupApi';

const SITES_ROUTE = '/inventory/sites';
const WAREHOUSES_ROUTE = '/inventory/warehouses';

interface CommonProps {
  disabled?: boolean;
  label?: string;
  /** `cell` for line grids (default), `form` for headers and FastTabs. */
  placement?: LookupPlacement;
  required?: boolean;
}

/**
 * D365 Site lookup, as the sales order uses it in its lines and header: searchable list of the
 * company's sites. When the site changes, the caller clears a warehouse of another site
 * (`warehouseInSite`).
 */
export function SiteLookupField({
  value,
  onChange,
  disabled,
  label,
  placement = 'cell',
  required,
}: CommonProps & {
  value: string | null | undefined;
  onChange: (siteId: string) => void;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const options = useSiteWarehouseOptions();
  return (
    <DimensionLookupHost
      placement={placement}
      name="site"
      label={label ?? t('siteWarehouseLookup.site', 'Site')}
      masterRoute={placement === 'form' ? SITES_ROUTE : undefined}
      value={String(value ?? '')}
      options={options.data?.sites ?? []}
      searchable
      lazyLoading={false}
      required={required}
      disabled={disabled || options.isLoading}
      onChange={(next) => onChange(String(next ?? ''))}
    />
  );
}

/**
 * D365 Warehouse lookup, as the sales order uses it: the warehouses of the given site (all of them
 * when no site is given). Picking a warehouse also reports its site, so the caller can fill or
 * correct the site.
 */
export function WarehouseLookupField({
  value,
  siteId,
  onChange,
  disabled,
  label,
  placement = 'cell',
  required,
  requireSite = false,
}: CommonProps & {
  value: string | null | undefined;
  /** The site: only its warehouses are offered. */
  siteId?: string | null;
  /** Offer no warehouse until a site is chosen (the sales order header does). */
  requireSite?: boolean;
  onChange: (warehouseId: string, warehouseSiteId: string) => void;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const options = useSiteWarehouseOptions();
  const warehouses = (options.data?.warehouses ?? []).filter((warehouse) =>
    siteId ? warehouse.siteId === siteId : !requireSite
  );
  return (
    <DimensionLookupHost
      placement={placement}
      name="warehouse"
      label={label ?? t('siteWarehouseLookup.warehouse', 'Warehouse')}
      masterRoute={placement === 'form' ? WAREHOUSES_ROUTE : undefined}
      value={String(value ?? '')}
      options={warehouses}
      searchable
      lazyLoading={false}
      required={required}
      disabled={disabled || options.isLoading}
      onChange={(next) => {
        const id = String(next ?? '');
        onChange(id, options.data?.warehouses.find((x) => x.id === id)?.siteId ?? '');
      }}
    />
  );
}
