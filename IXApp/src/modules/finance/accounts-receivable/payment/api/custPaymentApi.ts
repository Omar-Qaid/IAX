import { apiDataRequirer } from '@core/api/apiResponseData';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';

export interface CustPaymentBankAccount {
  accountId: string;
  name: string;
  currencyCode: string;
}

export interface CustPaymentPostRequest {
  custAccount: string;
  bankAccountId: string;
  amount: number;
  paymentDate: string;
  paymMode?: string;
  /** An invoice to settle; omitted, the server settles the oldest open invoices. */
  settleInvoiceId?: string;
  settleAutomatically: boolean;
  prepayment: boolean;
  requestId: string;
}

export interface CustPaymentPostResult {
  journalNum: string;
  voucher: string;
  amount: number;
  /** What the payment could not settle and stays open on the customer. */
  unsettled?: number;
  settled?: number;
}

const unwrap = apiDataRequirer();

export interface CustRefundRequest {
  custAccount: string;
  bankAccountId: string;
  journalName: string;
  creditRecId: number;
  refundDate: string;
  requestId: string;
}

export const custPaymentApi = {
  async refund(request: CustRefundRequest): Promise<CustPaymentPostResult> {
    const { data } = await apiClient.post<ApiResponse<CustPaymentPostResult>>(
      '/v1/customer-payments/refund',
      request
    );
    return unwrap(data, 'The customer refund could not be posted.');
  },
  async reverse(journalNum: string, reversalDate: string): Promise<unknown> {
    const { data } = await apiClient.post<ApiResponse<unknown>>(
      `/v1/customer-payments/${encodeURIComponent(journalNum)}/reverse`,
      undefined,
      { params: { reversalDate } }
    );
    return unwrap(data, 'The customer payment could not be reversed.');
  },
  async bankAccounts(signal?: AbortSignal): Promise<CustPaymentBankAccount[]> {
    const { data } = await apiClient.get<ApiResponse<CustPaymentBankAccount[]>>(
      '/v1/customer-payments/bank-accounts',
      { signal }
    );
    return unwrap(data, 'Unable to load bank accounts.');
  },
  async post(request: CustPaymentPostRequest): Promise<CustPaymentPostResult> {
    const { data } = await apiClient.post<ApiResponse<CustPaymentPostResult>>(
      '/v1/customer-payments',
      request
    );
    return unwrap(data, 'The customer payment could not be posted.');
  },
};
