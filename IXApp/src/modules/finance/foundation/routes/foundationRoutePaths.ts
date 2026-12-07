export const FOUNDATION_ROUTE_PATHS = {
  ROOT: '/foundation',
  CURRENCIES: '/foundation/currencies',
  EXCHANGE_RATE_TYPES: '/foundation/exchange-rate-types',
  EXCHANGE_RATES: '/foundation/exchange-rates',
  CHARGES_CODES: '/foundation/charges-codes',
  /** D365 Customer charges groups and Vendor charges groups (MarkupGroup, one grid per module). */
  CUSTOMER_CHARGES_GROUPS: '/accounts-receivable/customer-charges-groups',
  VENDOR_CHARGES_GROUPS: '/accounts-payable/vendor-charges-groups',
} as const;
