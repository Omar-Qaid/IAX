import { requireApiData } from '@core/api/apiResponseData';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';

/** One posted ledger line of the voucher transactions inquiry. */
export interface LedgerTransVoucherRecord {
  recId: number;
  journalNumber: string;
  voucher: string;
  transDate: string;
  yearClosed: boolean;
  ledgerAccount: string;
  accountName: string;
  description: string;
  currencyCode: string;
  amountCur: number;
  amountMst: number;
  postingType: string;
  mainAccountId?: string;
  documentNumber?: string;
  documentDate?: string | null;
  /** D365 General tab values. */
  postingLayer?: string;
  periodType?: string;
  transactionType?: string;
  crediting?: boolean;
  correction?: boolean;
  quantity?: number;
  amountReporting?: number;
  reportingDate?: string | null;
  level?: number;
  reversed?: boolean;
}

export interface LedgerTransVoucherQuery {
  voucher?: string | null;
  journalNumber?: string | null;
  mainAccount?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
}

export const ledgerTransVoucherApi = {
  async load(
    query: LedgerTransVoucherQuery,
    signal?: AbortSignal
  ): Promise<LedgerTransVoucherRecord[]> {
    const { data } = await apiClient.get<ApiResponse<LedgerTransVoucherRecord[]>>(
      '/v1/LedgerTransVoucher',
      {
        params: {
          voucher: query.voucher || undefined,
          journalNumber: query.journalNumber || undefined,
          mainAccount: query.mainAccount || undefined,
          fromDate: query.fromDate || undefined,
          toDate: query.toDate || undefined,
        },
        signal,
      }
    );
    return requireApiData(data, { message: 'Unable to load voucher transactions.' });
  },
};

/** One line of D365 Reversed tracing: a ledger line of a reversed journal or of its reversal. */
export interface ReversedTracingRecord {
  recId: number;
  module: string;
  journalNumber: string;
  voucher: string;
  transDate: string;
  number: string;
  name: string;
  text: string;
  currencyCode: string;
  amountCur: number;
  amountMst: number;
  table: string;
  isReversal: boolean;
}

export const reversedTracingApi = {
  async load(
    voucher: string,
    transDate?: string | null,
    signal?: AbortSignal
  ): Promise<ReversedTracingRecord[]> {
    const { data } = await apiClient.get<ApiResponse<ReversedTracingRecord[]>>(
      '/v1/LedgerTransVoucher/reversed-tracing',
      { params: { voucher, transDate: transDate?.slice(0, 10) || undefined }, signal }
    );
    return requireApiData(data, { message: 'Unable to load the reversed tracing.' });
  },
};

/** One line of Transaction origin: a ledger, sales tax, customer or vendor transaction of a voucher. */
export interface TransactionOriginRecord {
  id: string;
  accountType: 'Ledger' | 'SalesTax' | 'Customer' | 'Vendor';
  voucher: string;
  transDate: string;
  account: string;
  name: string;
  description: string;
  currencyCode: string;
  amountCur: number;
  amountMst: number;
  amountReporting: number;
  table: string;
}

export const transactionOriginApi = {
  async load(
    voucher: string,
    transDate?: string | null,
    signal?: AbortSignal
  ): Promise<TransactionOriginRecord[]> {
    const { data } = await apiClient.get<ApiResponse<TransactionOriginRecord[]>>(
      '/v1/LedgerTransVoucher/origin',
      { params: { voucher, transDate: transDate || undefined }, signal }
    );
    return requireApiData(data, { message: 'Unable to load the transaction origin.' });
  },
};

/** One entry of the voucher's Audit trail: the posting that created it. */
export interface AuditTrailRecord {
  createdId: number;
  type: string;
  description: string;
  createdBy: string;
  createdAt: string | null;
  journalNumber: string;
}

export const auditTrailApi = {
  async load(
    voucher: string,
    transDate?: string | null,
    signal?: AbortSignal
  ): Promise<AuditTrailRecord[]> {
    const { data } = await apiClient.get<ApiResponse<AuditTrailRecord[]>>(
      '/v1/LedgerTransVoucher/audit-trail',
      { params: { voucher, transDate: transDate || undefined }, signal }
    );
    return requireApiData(data, { message: 'Unable to load the audit trail.' });
  },
};

/** D365 Reverse transactions: what the voucher's reversal covers, or why it is refused. */
export interface VoucherReversalPreview {
  vouchers: number;
  lines: number;
  journalNum: string;
  error: string | null;
}

export interface VoucherReversalRequest {
  voucher: string;
  transDate: string;
  useExistingDate: boolean;
  reversalDate: string | null;
  reasonComment: string;
}

/** Reverse transactions on the voucher page; the server reverses the general journal that posted it. */
export const voucherReversalApi = {
  async preview(
    voucher: string,
    transDate: string,
    signal?: AbortSignal
  ): Promise<VoucherReversalPreview> {
    const { data } = await apiClient.get<ApiResponse<VoucherReversalPreview>>(
      '/v1/LedgerJournalTable/vouchers/reversal-preview',
      { params: { voucher, transDate: transDate.slice(0, 10) }, signal }
    );
    return requireApiData(data, { message: 'Unable to check the voucher reversal.' });
  },
  async reverse(request: VoucherReversalRequest): Promise<{ journalNum: string }> {
    const { data } = await apiClient.post<{ journalNum: string }>(
      '/v1/LedgerJournalTable/vouchers/reverse',
      { ...request, transDate: request.transDate.slice(0, 10) }
    );
    return data;
  },
};
