import { apiClient } from '@core/api/apiClient';

/** One run of D365 Year-end close history. */
export interface YearEndCloseHistoryRecord {
  recId: number;
  processDateTime: string;
  ledgerName: string;
  fiscalYear: string;
  voucher: string;
}

/** Parameters of D365 Run year-end close for the company ledger. */
export interface YearEndCloseRequest {
  fiscalCalendarYearId: number;
  retainedEarningsMainAccountId: string;
  createClosingTransaction: boolean;
  permanentlyCloseYear: boolean;
}

const endpoint = '/v1/LedgerYearEndClose';

export const yearEndCloseApi = {
  async history(signal?: AbortSignal): Promise<YearEndCloseHistoryRecord[]> {
    return (await apiClient.get<YearEndCloseHistoryRecord[]>(`${endpoint}/history`, { signal }))
      .data;
  },
  async close(request: YearEndCloseRequest): Promise<{ message?: string }> {
    return (
      await apiClient.post<{ message?: string }>(endpoint, {
        ...request,
        retainedEarningsLedgerDimension: 0,
      })
    ).data;
  },
};
