import { apiClient } from '@core/api/apiClient';

/** Main accounts a revaluation includes (LedgerExchAdjMainAccounts). */
export const LEDGER_EXCH_ADJ_MAIN_ACCOUNTS = ['all', 'balanceSheet', 'profitAndLoss'] as const;

/** One run of D365 Foreign currency revaluation (LedgerExchAdj). */
export interface LedgerExchAdjRecord {
  recId: number;
  processDateTime: string;
  legalEntity: string;
  fromDate: string;
  toDate: string;
  dateOfRate: string;
  mainAccounts: number;
  currencies: string;
  voucher: string;
  reversed: boolean;
  reversalVoucher: string;
  reviewed: boolean;
  notes: string;
}

/** Parameters of the Foreign currency revaluation dialog. */
export interface LedgerExchAdjRequest {
  fromDate: string;
  toDate: string;
  dateOfRate: string;
  mainAccounts: number;
  currencies: string[];
  excludeReportingCurrency: boolean;
}

/** One revalued balance of the preview. */
export interface LedgerExchAdjLine {
  ledgerDimension: number;
  ledgerAccount: string;
  mainAccountId: string;
  name: string;
  currencyCode: string;
  transactionBalance: number;
  accountingBalance: number;
  revaluedAmount: number;
  adjustment: number;
  reportingAdjustment: number;
  gainLossAccount: string;
}

const endpoint = '/v1/LedgerExchAdj';

export const ledgerExchAdjApi = {
  async list(signal?: AbortSignal): Promise<LedgerExchAdjRecord[]> {
    return (await apiClient.get<LedgerExchAdjRecord[]>(endpoint, { signal })).data;
  },
  async preview(request: LedgerExchAdjRequest): Promise<LedgerExchAdjLine[]> {
    return (await apiClient.post<LedgerExchAdjLine[]>(`${endpoint}/preview`, request)).data;
  },
  /** Posts the run; the response has `message` instead of a run when nothing needed revaluation. */
  async post(
    request: LedgerExchAdjRequest
  ): Promise<Partial<LedgerExchAdjRecord> & { message?: string }> {
    return (
      await apiClient.post<Partial<LedgerExchAdjRecord> & { message?: string }>(endpoint, request)
    ).data;
  },
  async reverse(recId: number, postingDate?: string): Promise<LedgerExchAdjRecord> {
    return (
      await apiClient.post<LedgerExchAdjRecord>(`${endpoint}/${recId}/reverse`, {
        postingDate: postingDate || null,
      })
    ).data;
  },
  async update(recId: number, reviewed: boolean, notes: string): Promise<LedgerExchAdjRecord> {
    return (await apiClient.put<LedgerExchAdjRecord>(`${endpoint}/${recId}`, { reviewed, notes }))
      .data;
  },
};
