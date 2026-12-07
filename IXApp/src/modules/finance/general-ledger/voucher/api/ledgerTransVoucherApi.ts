import { apiClient } from '@core/api/apiClient';
import { ApiError } from '@core/api/apiError';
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
}

export interface LedgerTransVoucherQuery {
  voucher?: string | null;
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
          mainAccount: query.mainAccount || undefined,
          fromDate: query.fromDate || undefined,
          toDate: query.toDate || undefined,
        },
        signal,
      }
    );
    if (!data.success || !data.data)
      throw new ApiError(data.message || 'Unable to load voucher transactions.', 500);
    return data.data;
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
    if (!data.success || !data.data)
      throw new ApiError(data.message || 'Unable to load the transaction origin.', 500);
    return data.data;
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
    if (!data.success || !data.data)
      throw new ApiError(data.message || 'Unable to load the audit trail.', 500);
    return data.data;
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
    if (!data.success || !data.data)
      throw new ApiError(data.message || 'Unable to check the voucher reversal.', 500);
    return data.data;
  },
  async reverse(request: VoucherReversalRequest): Promise<{ journalNum: string }> {
    const { data } = await apiClient.post<{ journalNum: string }>(
      '/v1/LedgerJournalTable/vouchers/reverse',
      { ...request, transDate: request.transDate.slice(0, 10) }
    );
    return data;
  },
};
