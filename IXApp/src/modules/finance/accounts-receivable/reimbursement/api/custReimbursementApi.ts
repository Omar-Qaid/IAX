import { apiClient } from '@core/api/apiClient';

export interface CustReimbursementRequest {
  summarizeCustomer: boolean;
  includeCustomersWithDebit: boolean;
  custAccount?: string;
  custGroup?: string;
  journalName: string;
  transDate?: string;
  requestId: string;
}
export interface CustReimbursementLine {
  custAccount: string;
  vendAccount: string;
  amount: number;
  journalNum: string | null;
  voucher: string | null;
  skippedReason: string | null;
}
export interface CustReimbursementResult {
  customers: CustReimbursementLine[];
  totalReimbursed: number;
}
/** D365 Accounts receivable > Periodic tasks > Reimbursement. */
export const custReimbursementApi = {
  async run(input: CustReimbursementRequest): Promise<CustReimbursementResult> {
    return (await apiClient.post<CustReimbursementResult>('/v1/CustReimbursement', input)).data;
  },
};
