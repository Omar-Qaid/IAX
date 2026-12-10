import { apiClient } from '@core/api/apiClient';
import { ApiError } from '@core/api/apiError';
import type { ApiResponse } from '@core/api/apiResponse';
import type { PartySettlementRole } from '@modules/Shared/components/party-settlement';

export type PartyStatisticsPeriodId =
  'CurrentMonth' | 'LastMonth' | 'YearToDate' | 'LastYear' | 'Total';

/** One row of Period statistics; startDate is null for the Total row. */
export interface PartyStatisticsPeriod {
  period: PartyStatisticsPeriodId;
  startDate: string | null;
  endDate: string;
  invoices: number;
  invoiceTotal: number;
  payments: number;
  paymentTotal: number;
  daysPayments: number;
}

/** Customer or vendor statistics, in the accounting currency. */
export interface PartyStatistics {
  accountNum: string;
  name: string;
  lastInvoiceDate: string | null;
  lastInvoice: string;
  lastInvoiceAmount: number;
  lastPaymentDate: string | null;
  lastPaymentNumber: string;
  lastPaymentAmount: number;
  created: string | null;
  modified: string | null;
  highestBalance: number;
  averageInvoice: number;
  periods: PartyStatisticsPeriod[];
}

export const partyStatisticsApi = {
  async load(
    role: PartySettlementRole,
    accountNum: string,
    signal?: AbortSignal
  ): Promise<PartyStatistics> {
    if (!accountNum.trim()) throw new ApiError('An account number is required.', 400);
    const resource = role === 'customer' ? 'customers' : 'vendors';
    const { data } = await apiClient.get<ApiResponse<PartyStatistics>>(
      `/v1/party-statistics/${resource}/${encodeURIComponent(accountNum.trim())}`,
      { signal }
    );
    if (!data.success || !data.data)
      throw new ApiError(data.message || 'Unable to load statistics.', 500);
    return data.data;
  },
};
