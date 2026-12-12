import React from 'react';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { LookupGridField } from '@shared/components/lookups/LookupGridField';
import { fetchReleasedProductLookupPage } from './releasedProductLookupApi';
import type { ReleasedProductLookupRow } from './types';

/** Released products list page, opened from the lookup label. */
const RELEASED_PRODUCTS_ROUTE = '/product-information/released-products';

/**
 * D365 item number lookup (released products): a server-paged grid of Item number, Search name,
 * Product name, Item group and Item type. Every document line that picks an item uses it, so the
 * lookup looks and searches the same on sales orders, inventory journals and transfer orders.
 */
export function ReleasedProductLookupField({
  value,
  onChange,
  disabled,
  label,
  gridCell = true,
}: {
  value: string | null | undefined;
  /** The picked item number and its lookup row (unit, price and names for defaults). */
  onChange: (itemNumber: string, item: ReleasedProductLookupRow | null) => void;
  disabled?: boolean;
  label?: string;
  gridCell?: boolean;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const text = (key: string, fallback: string) => t(`releasedProductLookup.${key}`, fallback);
  return (
    <LookupGridField<ReleasedProductLookupRow>
      name="itemNumber"
      gridCell={gridCell}
      label={label ?? text('itemNumber', 'Item number')}
      masterRoute={RELEASED_PRODUCTS_ROUTE}
      value={value || null}
      valueField="itemNumber"
      labelField="itemNumber"
      queryKey={['released-product-lookup', company]}
      fetchPage={fetchReleasedProductLookupPage}
      columns={[
        { field: 'itemNumber', header: text('itemNumber', 'Item number'), width: 130 },
        { field: 'searchName', header: text('searchName', 'Search name'), width: 130 },
        { field: 'productName', header: text('productName', 'Product name'), width: 180 },
        { field: 'itemGroup', header: text('itemGroup', 'Item group'), width: 130 },
        { field: 'itemType', header: text('itemType', 'Item type'), width: 110 },
      ]}
      popupWidth={740}
      disabled={disabled}
      onChange={(next, row) => onChange(next == null ? '' : String(next), row ?? null)}
    />
  );
}
