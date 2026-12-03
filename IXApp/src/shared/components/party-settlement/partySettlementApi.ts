import { apiClient } from '@core/api/apiClient';
import { ApiError } from '@core/api/apiError';
import type { ApiResponse } from '@core/api/apiResponse';
import type {
  PartySettledTransaction,
  PartySettlementFilter,
  PartySettlementReversal,
  PartySettlementRole,
  PartySettlementRow,
} from './types';

const resource = (role: PartySettlementRole) => (role === 'customer' ? 'customers' : 'vendors');
const accountPath = (role: PartySettlementRole, accountNum: string) => {
  if (!accountNum.trim()) throw new ApiError('An account number is required.', 400);
  return `/v1/party-settlements/${resource(role)}/${encodeURIComponent(accountNum.trim())}`;
};

/**
 * Settlement inquiries shared by customers and vendors, and the existing subledger reversal
 * endpoints (`customer-settlements` / `vendor-settlements`) behind Undo settlement.
 */
export const partySettlementApi = {
  async settlements(
    role: PartySettlementRole,
    accountNum: string,
    filter: PartySettlementFilter = {},
    signal?: AbortSignal
  ): Promise<PartySettlementRow[]> {
    const { data } = await apiClient.get<ApiResponse<PartySettlementRow[]>>(
      accountPath(role, accountNum),
      {
        params: {
          transRecId: filter.transRecId || undefined,
          fromDate: filter.fromDate || undefined,
          toDate: filter.toDate || undefined,
          reversibleOnly: filter.reversibleOnly || undefined,
        },
        signal,
      }
    );
    if (!data.success || !data.data)
      throw new ApiError(data.message || 'Unable to load settlements.', 500);
    return data.data;
  },

  async settledTransactions(
    role: PartySettlementRole,
    accountNum: string,
    transRecId: number,
    signal?: AbortSignal
  ): Promise<PartySettledTransaction[]> {
    const { data } = await apiClient.get<ApiResponse<PartySettledTransaction[]>>(
      `${accountPath(role, accountNum)}/transactions/${transRecId}`,
      { signal }
    );
    if (!data.success || !data.data)
      throw new ApiError(data.message || 'Unable to load the settled transactions.', 500);
    return data.data;
  },

  /** Reverses one posted settlement voucher, restoring the open balances it closed. */
  async reverse(
    role: PartySettlementRole,
    settlementVoucher: string,
    reversalDate: string
  ): Promise<PartySettlementReversal> {
    const base = role === 'customer' ? 'customer-settlements' : 'vendor-settlements';
    const { data } = await apiClient.post<ApiResponse<{ reversalVoucher?: string }>>(
      `/v1/${base}/${encodeURIComponent(settlementVoucher)}/reverse`,
      undefined,
      { params: { reversalDate } }
    );
    if (!data.success) throw new ApiError(data.message || 'Settlement reversal failed.', 500);
    return { settlementVoucher, reversalVoucher: data.data?.reversalVoucher ?? '' };
  },
};
