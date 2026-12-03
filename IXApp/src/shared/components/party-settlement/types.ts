/** Which subledger the settlements belong to: CustSettlement or VendSettlement. */
export type PartySettlementRole = 'customer' | 'vendor';

/**
 * One settlement row seen from one of the two transactions it settled (D365 CustSettlement /
 * VendSettlement). Amounts are the row's own transaction side: positive for a debit such as a
 * customer invoice, negative for a credit such as a payment. A reversal is its own row with the
 * amounts negated and `canBeReversed` false.
 */
export interface PartySettlementRow {
  recId: number;
  settlementVoucher: string;
  settlementDate: string;
  accountNum: string;
  company: string;
  transRecId: number;
  voucher: string;
  invoice: string;
  transactionType: string;
  transDate: string;
  dueDate: string;
  currencyCode: string;
  amountSettledCur: number;
  amountSettledMst: number;
  cashDiscountUsed: number;
  exchangeAdjustment: number;
  offsetRecId: number;
  offsetVoucher: string;
  offsetInvoice: string;
  offsetAccountNum: string;
  offsetCompany: string;
  offsetCurrencyCode: string;
  offsetAmountCur: number;
  createdBy: string;
  canBeReversed: boolean;
}

/** One transaction of View settlements: the selected one, or one settled against it. */
export interface PartySettledTransaction {
  recId: number;
  isSelected: boolean;
  voucher: string;
  invoice: string;
  transactionType: string;
  transDate: string;
  settlementDate: string;
  currencyCode: string;
  documentAmountCur: number;
  amountSettledCur: number;
  amountSettledMst: number;
  balanceCur: number;
  paymentReference: string;
  company: string;
}

export interface PartySettlementFilter {
  transRecId?: number;
  fromDate?: string;
  toDate?: string;
  reversibleOnly?: boolean;
}

export interface PartySettlementReversal {
  settlementVoucher: string;
  reversalVoucher: string;
}
