import React from 'react';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import {
  DimensionLookupHost,
  type LookupPlacement,
} from '@shared/components/lookups/DimensionLookupHost';
import type { LookupOption } from '@shared/components/lookups/types';
import { fetchLedgerAccountLookupPage } from './ledgerAccountLookupApi';

/**
 * D365 ledger account lookup (main account + dimensions), as the sales order uses it for line
 * ledger accounts: used for offset accounts, charge accounts and line accounts. The value is the
 * ledger dimension RecId; `displayText` shows the current account before the list loads.
 */
export function LedgerAccountLookupField({
  value,
  displayText,
  onChange,
  disabled,
  label,
  placement = 'cell',
  required,
  previewEntity,
}: {
  value: number | null | undefined;
  /** The current account's text (e.g. "110100-…"), shown until the list is loaded. */
  displayText?: string;
  /** The picked ledger dimension RecId (0 when cleared) and its option. */
  onChange: (ledgerDimension: number, option: LookupOption | null) => void;
  disabled?: boolean;
  label?: string;
  placement?: LookupPlacement;
  required?: boolean;
  previewEntity?: string;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  return (
    <DimensionLookupHost
      placement={placement}
      name="ledgerDimension"
      label={label ?? t('ledgerAccountLookup.account', 'Account')}
      previewEntity={previewEntity}
      value={value || null}
      options={value ? [{ id: value, code: displayText || String(value), name: '' }] : []}
      queryKey={['ledger-account-lookup', company]}
      fetchPage={fetchLedgerAccountLookupPage}
      searchable
      lazyLoading
      sideMode="server"
      required={required}
      disabled={disabled}
      onChange={(next, option) => {
        const selected = Array.isArray(option) ? (option[0] ?? null) : (option ?? null);
        onChange(Number(next) || 0, selected);
      }}
    />
  );
}
