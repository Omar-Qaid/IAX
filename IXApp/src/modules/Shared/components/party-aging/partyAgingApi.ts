import { requireApiData } from '@core/api/apiResponseData';
import { apiClient } from '@core/api/apiClient';
import { ApiError } from '@core/api/apiError';
import type { ApiResponse } from '@core/api/apiResponse';
import type { PartySettlementRole } from '@modules/Shared/components/party-settlement';

/** Which date of an open transaction decides its aging period. */
export type PartyAgingCriteria = 'TransactionDate' | 'DueDate';

/** One aging period: Current, 30, 60, 90, 120, 120+ or Total. */
export interface PartyAgingPeriod {
  period: string;
  startDate: string | null;
  endDate: string | null;
  openInvoices: number;
  openPayments: number;
  balance: number;
}

/** Customer or vendor aging statistics, in the accounting currency. */
export interface PartyAging {
  accountNum: string;
  name: string;
  asOfDate: string;
  agingPeriodDefinition: string;
  periods: PartyAgingPeriod[];
  total: PartyAgingPeriod;
}

export const partyAgingApi = {
  async load(
    role: PartySettlementRole,
    accountNum: string,
    criteria: PartyAgingCriteria,
    signal?: AbortSignal
  ): Promise<PartyAging> {
    if (!accountNum.trim()) throw new ApiError('An account number is required.', 400);
    const resource = role === 'customer' ? 'customers' : 'vendors';
    const { data } = await apiClient.get<ApiResponse<PartyAging>>(
      `/v1/party-aging/${resource}/${encodeURIComponent(accountNum.trim())}`,
      { params: { criteria }, signal }
    );
    return requireApiData(data, { message: 'Unable to load aging statistics.' });
  },
};
