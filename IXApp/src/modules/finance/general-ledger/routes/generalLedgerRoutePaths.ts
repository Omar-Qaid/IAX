/** General ledger routes. */
export const GENERAL_LEDGER_ROUTE_PATHS = {
  VENDOR_PARAMETERS: '/accounts-payable/vendor-parameters',
  MAIN_ACCOUNTS: '/general-ledger/main-accounts',
  /** Main accounts of one chart; `account` opens a main account, `mode: 'new'` starts a new one. */
  mainAccountsForChart: (chart: number, options: { account?: string; mode?: 'new' } = {}) => {
    const params = new URLSearchParams({ chart: String(chart) });
    if (options.account) params.set('account', options.account);
    if (options.mode) params.set('mode', options.mode);
    return `/general-ledger/main-accounts?${params.toString()}`;
  },
  /** D365 Chart of accounts (LedgerChartOfAccounts). */
  CHARTS_OF_ACCOUNTS: '/general-ledger/charts-of-accounts',
  /** D365 Main account categories (MainAccountCategory). */
  MAIN_ACCOUNT_CATEGORIES: '/general-ledger/main-account-categories',
  VOUCHER_TRANSACTIONS: '/general-ledger/LedgerTransVoucher',
  /** D365 LedgerTransAccount: posted transactions of one main account. */
  LEDGER_TRANS_ACCOUNT: '/general-ledger/LedgerTransAccount',
  ledgerTransAccount: (mainAccount: string) =>
    `/general-ledger/LedgerTransAccount?mainAccount=${encodeURIComponent(mainAccount)}`,
  /** D365 Audit trail (TransactionLog): the postings that created a voucher. */
  AUDIT_TRAIL: '/general-ledger/TransactionLog',
  auditTrail: (voucher: string, transDate?: string | null, reference?: string | null) => {
    const params = new URLSearchParams({ voucher });
    if (transDate) params.set('transDate', transDate.slice(0, 10));
    if (reference) params.set('reference', reference);
    return `/general-ledger/TransactionLog?${params.toString()}`;
  },
  /** D365 Original document: the documents that posted a voucher. */
  ORIGINAL_DOCUMENT: '/general-ledger/OriginalDocuments',
  originalDocument: (voucher: string) =>
    `/general-ledger/OriginalDocuments?voucher=${encodeURIComponent(voucher)}`,
  /** D365 Accounting source explorer, for a voucher or a main account. */
  ACCOUNTING_SOURCE_EXPLORER: '/general-ledger/AccountingSourceExplorer',
  accountingSourceExplorer: (
    filter: { voucher?: string | null; mainAccount?: string | null },
    reference?: string | null
  ) => {
    const params = new URLSearchParams();
    if (filter.voucher) params.set('voucher', filter.voucher);
    if (filter.mainAccount) params.set('mainAccount', filter.mainAccount);
    if (reference) params.set('reference', reference);
    return `/general-ledger/AccountingSourceExplorer?${params.toString()}`;
  },
  /** D365 Transaction origin (LedgerTransBase): everything one voucher posted. */
  TRANSACTION_ORIGIN: '/general-ledger/LedgerTransBase',
  transactionOrigin: (voucher: string, transDate?: string | null) => {
    const params = new URLSearchParams({ voucher });
    if (transDate) params.set('transDate', transDate.slice(0, 10));
    return `/general-ledger/LedgerTransBase?${params.toString()}`;
  },
  /** D365 Journal names setup (LedgerJournalName). */
  LEDGER_JOURNAL_SETUP: '/general-ledger/LedgerJournalSetup',
  /** D365 General ledger parameters (LedgerParameters). */
  LEDGER_PARAMETERS: '/general-ledger/parameters',
  /** D365 financial reasons (ReasonTable). */
  FINANCIAL_REASONS: '/general-ledger/financial-reasons',
  /** D365 vendor methods of payment (VendPaymModeTable). Listed here until an AP menu exists. */
  VENDOR_PAYMENT_METHODS: '/accounts-payable/vendor-payment-methods',
  /** D365 general journal (LedgerJournalType Daily). */
  LEDGER_JOURNAL_LIST_DAILY: '/general-ledger/LedgerJournalListDaily',
  LEDGER_JOURNAL_TRANS_DAILY: '/general-ledger/LedgerJournalTransDaily/:journalId',
  ledgerJournalTransDaily: (journalId: string | number) =>
    `/general-ledger/LedgerJournalTransDaily/${encodeURIComponent(journalId)}`,
  /** D365 VendTrans: one vendor's transactions. */
  VEND_TRANS: '/accounts-payable/VendTrans/:accountNum',
  vendTrans: (accountNum: string) =>
    `/accounts-payable/VendTrans/${encodeURIComponent(accountNum)}`,
  /** Vendor statistics: a vendor's invoice, payment and period statistics. */
  VEND_STATISTICS: '/accounts-payable/VendStatistics/:accountNum',
  vendStatistics: (accountNum: string) =>
    `/accounts-payable/VendStatistics/${encodeURIComponent(accountNum)}`,
  /** Vendor aging statistics (D365 CustVendAgingStatistics): open balance by aging period. */
  VEND_AGING_STATISTICS: '/accounts-payable/VendAgingStatistics/:accountNum',
  vendAgingStatistics: (accountNum: string) =>
    `/accounts-payable/VendAgingStatistics/${encodeURIComponent(accountNum)}`,
  /** D365 VendSettlement (Settlement history) of a vendor, or of one transaction with ?transRecId=. */
  VEND_SETTLEMENT: '/accounts-payable/VendSettlement/:accountNum',
  vendSettlement: (accountNum: string, transRecId?: number, subject?: string) => {
    const params = new URLSearchParams();
    if (transRecId) params.set('transRecId', String(transRecId));
    if (subject) params.set('subject', subject);
    const query = params.toString();
    return `/accounts-payable/VendSettlement/${encodeURIComponent(accountNum)}${query ? `?${query}` : ''}`;
  },
  /** D365 vendor payment journal (LedgerJournalType Payment). */
  LEDGER_JOURNAL_LIST_VEND_PAYM: '/accounts-payable/LedgerJournalListVendPaym',
  LEDGER_JOURNAL_TRANS_VEND_PAYM: '/accounts-payable/LedgerJournalTransVendPaym/:journalId',
  ledgerJournalTransVendPaym: (journalId: string | number) =>
    `/accounts-payable/LedgerJournalTransVendPaym/${encodeURIComponent(journalId)}`,
} as const;
