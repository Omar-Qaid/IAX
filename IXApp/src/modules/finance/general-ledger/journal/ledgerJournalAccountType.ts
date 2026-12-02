/**
 * D365 F&O LedgerJournalACType platform values (AOT: Bank = 6). The values are not sequential,
 * so pages compare against these names rather than literal numbers.
 */
export const LEDGER_JOURNAL_AC_TYPE = {
  Ledger: 0,
  Cust: 1,
  Vend: 2,
  Project: 3,
  FixedAssets: 5,
  Bank: 6,
} as const;
