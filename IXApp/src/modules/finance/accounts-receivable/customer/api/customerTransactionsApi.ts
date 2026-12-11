import { requireApiData } from '@core/api/apiResponseData';
import { apiClient } from '@core/api/apiClient';
import { ApiError } from '@core/api/apiError';
import type { ApiResponse } from '@core/api/apiResponse';

/** One CustTrans row of the customer transactions inquiry. */
export interface CustomerTransaction {
  recId: number;
  voucher: string;
  transactionType: string;
  transDate: string;
  invoice: string;
  description: string;
  amountCur: number;
  balanceCur: number;
  currencyCode: string;
  amountMst: number;
  balanceMst: number;
  department: string | null;
  costCenter: string | null;
  /** Legal entity and account of a global transactions row; absent on the single-company list. */
  dataAreaId?: string;
  accountNum?: string;
}

export interface CustomerGlobalTransactions {
  /** The legal entities where the customer's party has an account and the user may read. */
  companies: string[];
  selectedCompanies: string[];
  rows: CustomerTransaction[];
}

/** Read-only CustTrans inquiries: one customer in the current company, or its party across legal entities. */
export const customerTransactionsApi = {
  async load(accountNum: string, signal?: AbortSignal): Promise<CustomerTransaction[]> {
    if (!accountNum.trim()) throw new ApiError('An account number is required.', 400);
    const { data } = await apiClient.get<ApiResponse<CustomerTransaction[]>>(
      '/v1/CustTrans/transactions',
      { params: { accountNum }, signal }
    );
    return requireApiData(data, { message: 'Unable to load customer transactions.' });
  },
  async loadGlobal(
    accountNum: string,
    companies: string[],
    signal?: AbortSignal
  ): Promise<CustomerGlobalTransactions> {
    if (!accountNum.trim()) throw new ApiError('An account number is required.', 400);
    const { data } = await apiClient.get<ApiResponse<CustomerGlobalTransactions>>(
      '/v1/CustTrans/global-transactions',
      {
        params: { accountNum, companies },
        paramsSerializer: { indexes: null },
        signal,
      }
    );
    return requireApiData(data, { message: 'Unable to load customer transactions.' });
  },
};
