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
/** D365 credit management settings (CredManParameters, checkpoints): outside basic scope, read only. */
export interface CreditManagementSettings {
  allowEditSalesOrder: number;
  releaseReasonCancel: string;
  checkPaymTermIncrease: number;
  checkCashDiscIncrease: number;
  releaseReasonOrderModified: string;
  checkCreditLimitWithPostLoadValidation: number;
  allowBlankCreditLimitExpiryDate: number;
  skipCreditCheckWhenReducingPackingSlip: number;
  skipCreditCheckWhenCancelingPackingSlip: number;
  preventQtyPickAndReleaseToWhs: number;
  deleteBlockedLoadLines: number;
  releaseReasonReady: string;
  daySalesOutstanding1: number;
  daySalesOutstanding2: number;
  avgBalOneMonth: number;
  avgBalTwoMonths: number;
  avgCreditLimitPercentMonths: number;
  avgExposurePercentMonths: number;
  creditLimitExchRateType: number;
  creditLimitAllowManualEditing: number;
  credManBypassInventoryReservations: number;
  restrictViewToOriginatingCompany: number;
  checkpoints: { documentStatus: number; proforma: number; graceDays: number }[];
}

export const creditLimitApi = {
  async creditManagement(signal?: AbortSignal): Promise<CreditManagementSettings> {
    return (await apiClient.get<CreditManagementSettings>(`${base}/credit-management`, { signal }))
      .data;
  },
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
