import React from 'react';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import {
  DimensionLookupHost,
  type LookupPlacement,
} from '@shared/components/lookups/DimensionLookupHost';
import { fetchUnitLookupPage } from './unitLookupApi';

/**
 * D365 Unit lookup of a document line, as the sales order uses it: units of measure, searched
 * and paged on the server.
 */
export function UnitLookupField({
  value,
  onChange,
  disabled,
  label,
  placement = 'cell',
  required,
  autoFocus,
}: {
  value: string | null | undefined;
  onChange: (unit: string) => void;
  disabled?: boolean;
  label?: string;
  placement?: LookupPlacement;
  required?: boolean;
  autoFocus?: boolean;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  return (
    <DimensionLookupHost
      placement={placement}
      name="unit"
      label={label ?? t('unitLookup.unit', 'Unit')}
      masterRoute={placement === 'form' ? '/inventory/units-of-measure' : undefined}
      value={value || null}
      options={value ? [{ id: value, code: value, name: value }] : []}
      queryKey={['unit-lookup', company]}
      fetchPage={fetchUnitLookupPage}
      searchable
      lazyLoading
      sideMode="server"
      required={required}
      autoFocus={autoFocus}
      disabled={disabled}
      onChange={(next) => onChange(next == null ? '' : String(next))}
    />
  );
}
