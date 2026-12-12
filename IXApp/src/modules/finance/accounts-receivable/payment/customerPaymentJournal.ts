import type { LedgerJournalKind } from '../../general-ledger/journal/config/journalKinds';
import { paymentJournalLineLayout } from '../../general-ledger/journal/config/paymentJournalLineLayout';
import { ACCOUNTS_RECEIVABLE_ROUTE_PATHS } from '../routes/accountsReceivableRoutePaths';
import { customerJournalApi } from './api/customerJournalApi';

/** D365 customer payment journal (LedgerJournalType CustPayment): customer-specific behaviour. */
export const CUSTOMER_PAYMENT_JOURNAL: LedgerJournalKind = {
  journalType: 7,
  title: 'Customer payment journal',
  linesTitle: 'Customer payments',
  journalTypeLabel: 'Customer payment',
  enterLabel: 'Enter customer payments',
  accountType: 1,
  accountLabel: 'Account',
  amountSide: 'credit',
  settlement: 'cust',
  partyApi: customerJournalApi,
  listPath: ACCOUNTS_RECEIVABLE_ROUTE_PATHS.LEDGER_JOURNAL_LIST_CUST_PAYM,
  linesPath: ACCOUNTS_RECEIVABLE_ROUTE_PATHS.ledgerJournalTransCustPaym,
  accountTransactions: {
    label: 'Customer transactions',
    path: ACCOUNTS_RECEIVABLE_ROUTE_PATHS.custTrans,
  },
  // D365 Customer payments line form: General, Payment fee, Bank, History, Payment.
  customize: { ...paymentJournalLineLayout('Customer') },
};
