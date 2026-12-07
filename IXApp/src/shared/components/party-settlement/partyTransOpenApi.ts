import { apiClient } from '@core/api/apiClient';
import { ApiError } from '@core/api/apiError';
import type { ApiResponse } from '@core/api/apiResponse';
import type { PartySettlementRole } from './types';

/** One open part of a posted customer or vendor transaction (CustTransOpen / VendTransOpen). */
export interface PartyTransOpenRow {
  recId: number;
  refRecId: number;
  accountNum: string;
  transDate: string;
  amountMst: number;
  amountCur: number;
  dueDate: string;
  /** Empty for vendors, whose open records carry no cash discount. */
  cashDiscDate: string | null;
  possibleCashDisc: number;
}

const base = (role: PartySettlementRole) =>
  `/v1/party-open-transactions/${role === 'customer' ? 'customers' : 'vendors'}`;

const data = <T>(response: ApiResponse<T>, fallback: string): T => {
  if (!response.success || response.data == null)
    throw new ApiError(response.message || fallback, 500);
  return response.data;
};

export const partyTransOpenApi = {
  async list(
    role: PartySettlementRole,
    transRecId: number,
    signal?: AbortSignal
  ): Promise<PartyTransOpenRow[]> {
    const response = await apiClient.get<ApiResponse<PartyTransOpenRow[]>>(
      `${base(role)}/${transRecId}`,
      { signal }
    );
    return data(response.data, 'Unable to load the open transactions.');
  },
  /** Changes the due date of one open record, the only field D365 lets change after posting here. */
  async updateDueDate(
    role: PartySettlementRole,
    openRecId: number,
    dueDate: string
  ): Promise<PartyTransOpenRow> {
    const response = await apiClient.put<ApiResponse<PartyTransOpenRow>>(
      `${base(role)}/open/${openRecId}`,
      { dueDate }
    );
    return data(response.data, 'Unable to change the due date.');
  },
};
