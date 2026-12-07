import { apiClient } from '@core/api/apiClient';

/** One main account of the trial balance (LedgerTrialBalance). */
export interface TrialBalanceLine {
  mainAccountId: string;
  name: string;
  debit: number;
  credit: number;
  debitBalance: number;
  creditBalance: number;
  openingDebit: number;
  openingCredit: number;
}

export interface TrialBalanceResult {
  fromDate: string;
  toDate: string;
  postingLayer: number;
  accountingCurrency: string;
  lines: TrialBalanceLine[];
  totalDebit: number;
  totalCredit: number;
  balanced: boolean;
}

/** CurrentOperationsTax posting layers; the basic ledger posts to Current only. */
export const POSTING_LAYERS = [{ value: 0, label: 'Current' }] as const;

export const trialBalanceApi = {
  async calculate(
    query: { fromDate: string; toDate: string; postingLayer: number },
    signal?: AbortSignal
  ): Promise<TrialBalanceResult> {
    return (await apiClient.get<TrialBalanceResult>('/v1/LedgerTrialBalance', { params: query, signal }))
      .data;
  },
};
