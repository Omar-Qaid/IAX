/** ?transRecId=&subject= of a settlement history link; empty when the whole account is shown. */
const settlementQuery = (transRecId?: number, subject?: string): string => {
  const params = new URLSearchParams();
  if (transRecId) params.set('transRecId', String(transRecId));
  if (subject) params.set('subject', subject);
  const query = params.toString();
  return query ? `?${query}` : '';
};

export const ACCOUNTS_RECEIVABLE_ROUTE_PATHS = {
  LEDGER_JOURNAL_LIST_CUST_PAYM: '/accounts-receivable/LedgerJournalListCustPaym',
  LEDGER_JOURNAL_TRANS_CUST_PAYM: '/accounts-receivable/LedgerJournalTransCustPaym/:journalId',
  ledgerJournalTransCustPaym: (journalId: string | number) =>
    `/accounts-receivable/LedgerJournalTransCustPaym/${encodeURIComponent(journalId)}`,
  CUST_SALES_LINES: '/accounts-receivable/CustSalesLines/:accountNum',
  custSalesLines: (accountNum: string) =>
    `/accounts-receivable/CustSalesLines/${encodeURIComponent(accountNum)}`,
  CUST_INVOICE_JOURNAL: '/accounts-receivable/CustInvoiceJournal',
  /** D365 Open customer invoices (CustOpenInvoicesListPage). */
  CUST_OPEN_INVOICES: '/accounts-receivable/CustOpenInvoicesListPage',
  customerInvoiceJournal: (accountNum: string) =>
    `/accounts-receivable/CustInvoiceJournal?customerAccount=${encodeURIComponent(accountNum)}`,
  ROOT: '/accounts-receivable',
  CUSTOMERS: '/accounts-receivable/customers',
  CUSTOMER_DETAILS: '/accounts-receivable/customers/:customerId',
  customer: (customerId: string) =>
    `/accounts-receivable/customers/${encodeURIComponent(customerId)}`,
  CUST_TRANS: '/accounts-receivable/CustTrans/:accountNum',
  custTrans: (accountNum: string) =>
    `/accounts-receivable/CustTrans/${encodeURIComponent(accountNum)}`,
  CUST_TRANS_GLOBAL: '/accounts-receivable/CustTransGlobal/:accountNum',
  custTransGlobal: (accountNum: string) =>
    `/accounts-receivable/CustTransGlobal/${encodeURIComponent(accountNum)}`,
  /** D365 CustStatistics: a customer's invoice, payment and period statistics. */
  CUST_STATISTICS: '/accounts-receivable/CustStatistics/:accountNum',
  custStatistics: (accountNum: string) =>
    `/accounts-receivable/CustStatistics/${encodeURIComponent(accountNum)}`,
  /** D365 CustVendAgingStatistics: a customer's open balance by aging period. */
  CUST_AGING_STATISTICS: '/accounts-receivable/CustAgingStatistics/:accountNum',
  custAgingStatistics: (accountNum: string) =>
    `/accounts-receivable/CustAgingStatistics/${encodeURIComponent(accountNum)}`,
  /** D365 CustSettlement (Settlement history) of a customer, or of one transaction with ?transRecId=. */
  CUST_SETTLEMENT: '/accounts-receivable/CustSettlement/:accountNum',
  custSettlement: (accountNum: string, transRecId?: number, subject?: string) =>
    `/accounts-receivable/CustSettlement/${encodeURIComponent(accountNum)}${settlementQuery(transRecId, subject)}`,
  CUSTOMER_OPEN_TRANSACTIONS: '/accounts-receivable/customer-open-transactions/:accountNum',
  customerOpenTransactions: (accountNum: string) =>
    `/accounts-receivable/customer-open-transactions/${encodeURIComponent(accountNum)}`,
  customerSalesOrders: (accountNum: string) =>
    `/accounts-receivable/sales-orders?customerAccount=${encodeURIComponent(accountNum)}`,
  CUSTOMER_PACKING_SLIPS: '/accounts-receivable/customer-packing-slips/:accountNum',
  customerPackingSlips: (accountNum: string) =>
    `/accounts-receivable/customer-packing-slips/${encodeURIComponent(accountNum)}`,
  FREE_TEXT_INVOICES: '/accounts-receivable/free-text-invoices',
  FREE_TEXT_INVOICE_DETAILS: '/accounts-receivable/free-text-invoices/:invoiceRecId',
  FREE_TEXT_INVOICE_NEW: '/accounts-receivable/free-text-invoices/new',
  freeTextInvoice: (recId: string | number) =>
    `/accounts-receivable/free-text-invoices/${encodeURIComponent(recId)}`,
  newFreeTextInvoice: (account?: string) =>
    `/accounts-receivable/free-text-invoices/new${account ? `?customerAccount=${encodeURIComponent(account)}` : ''}`,
  customerFreeTextInvoices: (accountNum: string) =>
    `/accounts-receivable/free-text-invoices?customerAccount=${encodeURIComponent(accountNum)}`,
  CUSTOMER_GROUPS: '/accounts-receivable/customer-groups',
  CUSTOMER_POSTING_PROFILES: '/accounts-receivable/customer-posting-profiles',
  CUSTOMER_PARAMETERS: '/accounts-receivable/customer-parameters',
  /** D365 Accounts receivable > Periodic tasks > Reimbursement. */
  CUSTOMER_REIMBURSEMENT: '/accounts-receivable/reimbursement',
  CUSTOMER_PAYMENT_METHODS: '/accounts-receivable/customer-payment-methods',
  CUSTOMER_PAYMENT_TERMS: '/accounts-receivable/customer-payment-terms',
  CASH_DISCOUNTS: '/accounts-receivable/cash-discounts',
  PAYMENT_SCHEDULES: '/accounts-receivable/payment-schedules',
  PAYMENT_DAYS: '/accounts-receivable/payment-days',
  CUSTOMER_BANK_ACCOUNTS: '/accounts-receivable/customer-bank-accounts/:accountNum',
  customerBankAccounts: (accountNum: string) =>
    `/accounts-receivable/customer-bank-accounts/${encodeURIComponent(accountNum)}`,
  TRADE_AGREEMENT_JOURNALS: '/accounts-receivable/trade-agreement-journals',
  PRICE_DISCOUNT_GROUPS: '/accounts-receivable/price-discount-groups',
  TRADE_AGREEMENT_JOURNAL_NAMES: '/accounts-receivable/trade-agreement-journal-names',
  SALES_ORDERS: '/accounts-receivable/sales-orders',
  BACKORDER_LINES: '/accounts-receivable/backorder-lines',
  backorderLines: (custAccount?: string) =>
    `/accounts-receivable/backorder-lines${custAccount ? `?custAccount=${encodeURIComponent(custAccount)}` : ''}`,
  SALES_ORDER_DETAILS: '/accounts-receivable/sales-orders/:salesOrderId',
  SALES_ORDER_CHARGES: '/accounts-receivable/sales-orders/:salesOrderId/charges',
  CUST_CONFIRM_JOURNAL: '/accounts-receivable/sales-orders/:salesOrderId/confirmations',
  CUST_PACKING_SLIP_JOURNAL: '/accounts-receivable/sales-orders/:salesOrderId/packing-slips',
  salesOrder: (salesOrderId: string) =>
    `/accounts-receivable/sales-orders/${encodeURIComponent(salesOrderId)}`,
  salesOrderCharges: (salesOrderId: string) =>
    `/accounts-receivable/sales-orders/${encodeURIComponent(salesOrderId)}/charges`,
  custConfirmJournal: (salesOrderId: string) =>
    `/accounts-receivable/sales-orders/${encodeURIComponent(salesOrderId)}/confirmations`,
  custPackingSlipJournal: (salesOrderId: string) =>
    `/accounts-receivable/sales-orders/${encodeURIComponent(salesOrderId)}/packing-slips`,
  salesOrderLineCharges: (salesOrderId: string, lineId: string) =>
    `/accounts-receivable/sales-orders/${encodeURIComponent(salesOrderId)}/charges?lineId=${encodeURIComponent(lineId)}`,
} as const;
