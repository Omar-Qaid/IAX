export const TAX_ROUTE_PATHS = {
  ROOT: '/tax',
  TAX_ACCOUNT_GROUPS: '/tax/ledger-posting-groups',
  TAX_AUTHORITIES: '/tax/authorities',
  TAX_PERIODS: '/tax/settlement-periods',
  TAX_CODES: '/tax/codes',
  TAX_GROUPS: '/tax/groups',
  TAX_ITEM_GROUPS: '/tax/item-groups',
  /** D365 sales tax parameters (TaxParameters). */
  TAX_PARAMETERS: '/tax/parameters',
  /** D365 Posted sales tax (TaxTrans), opened from a posted voucher. */
  POSTED_SALES_TAX: '/tax/TaxTrans',
  /** Posted sales tax of one voucher; `reference` names the record it was opened from. */
  postedSalesTax: (voucher: string, transDate?: string | null, reference?: string | null) => {
    const params = new URLSearchParams({ voucher });
    if (transDate) params.set('transDate', transDate.slice(0, 10));
    if (reference) params.set('reference', reference);
    return `/tax/TaxTrans?${params.toString()}`;
  },
} as const;

// Saved links from before Tax became a separate module remain valid.
export const LEGACY_TAX_ROUTE_PATHS = {
  TAX_AUTHORITIES: '/foundation/tax-authorities',
  TAX_PERIODS: '/foundation/tax-periods',
  TAX_CODES: '/foundation/tax-codes',
  TAX_GROUPS: '/foundation/tax-groups',
  TAX_ITEM_GROUPS: '/foundation/tax-item-groups',
} as const;
