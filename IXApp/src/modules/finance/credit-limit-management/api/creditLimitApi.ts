import { apiClient } from '@core/api/apiClient';

/** D365 credit limit fields of CustParameters (Credit limit management). */
export interface CreditLimitParameters {
  /** TypeOfCreditmaxCheck: 0 None, 1 Balance, 2 BalanceDelivered, 3 BalanceAll. */
  creditMaxCheck: number;
  creditLimitCheckSales: number;
  creditLimitCheckFreeInvoice: number;
  creditError: number;
  /** CreditLineErrorType: 0 Error, 1 Warning (2 MCRReview is Retail, refused). */
  creditLineError: number;
}
export interface CustomerCredit {
  accountNum: string;
  name: string;
  creditMax: number;
  mandatoryCreditLimit: boolean;
  balance: number;
  exposure: number;
  available: number | null;
  checkType: number;
}
const base = '/v1/CreditLimitManagement';
export const creditLimitApi = {
  async parameters(signal?: AbortSignal): Promise<CreditLimitParameters> {
    return (await apiClient.get<CreditLimitParameters>(`${base}/parameters`, { signal })).data;
  },
  async saveParameters(input: CreditLimitParameters): Promise<CreditLimitParameters> {
    return (await apiClient.put<CreditLimitParameters>(`${base}/parameters`, input)).data;
  },
  async customers(signal?: AbortSignal): Promise<CustomerCredit[]> {
    return (await apiClient.get<CustomerCredit[]>(`${base}/customers`, { signal })).data;
  },
};
