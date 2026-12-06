import { ApiError } from '@core/api/apiError';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';

/** One InventClosing run: an inventory close, a recalculation or the cancellation of one. */
export interface InventClosingRecord {
  recId: number;
  transDate: string;
  executed: string;
  voucher: string;
  scopeItemId: string;
  periodCode: string;
  runNum: number;
  /** D365 InventAdjustmentType: None 0, Adjustment 1, Closing 2. */
  adjustmentType: number;
  /** D365 InventCostStatus: None 0, Finished 1, Running 2, Error 3. */
  inventCostStatus: number;
  /** The run was reversed by a later cancellation run. */
  cancellation: boolean;
  /** This run is the cancellation of another run. */
  cancelClosing: boolean;
  active: boolean;
  runRecalculation: boolean;
  notes?: string | null;
}

export interface InventCloseResult {
  closingRecId: number;
  voucher: string;
  issuesSettled: number;
  settlementsCreated: number;
  ledgerEntriesCreated: number;
  totalAdjustment: number;
  unsettledIssues: Array<{ transactionRecId: number; itemId: string; remainingQuantity: number }>;
}

const endpoint = '/v1/inventory-costing';
const data = <T>(response: ApiResponse<T>): T => {
  if (!response.success || response.data == null)
    throw new ApiError(response.message || 'Inventory closing request failed.', 500);
  return response.data;
};
/** Refusals come back as 4xx with an ApiResponse body; surface its message. */
async function send<T>(request: () => Promise<{ data: ApiResponse<T> }>): Promise<T> {
  try {
    return data((await request()).data);
  } catch (cause) {
    const body = (cause as { response?: { data?: ApiResponse<unknown>; status?: number } })
      .response;
    if (body?.data?.message) throw new ApiError(body.data.message, body.status ?? 500);
    throw cause;
  }
}

export const inventClosingApi = {
  list: (signal?: AbortSignal) =>
    send(() =>
      apiClient.get<ApiResponse<InventClosingRecord[]>>(`${endpoint}/closings`, { signal })
    ),
  /** D365 Close procedure > Close inventory: settles issues against receipts up to the date. */
  close: (cutoff: string) =>
    send(() => apiClient.post<ApiResponse<InventCloseResult>>(`${endpoint}/close`, { cutoff })),
  /** D365 Recalculation: adjusts issue costs up to the date without closing the period. */
  recalculate: (cutoff: string) =>
    send(() =>
      apiClient.post<ApiResponse<InventCloseResult>>(`${endpoint}/recalculate`, { cutoff })
    ),
  /** D365 Reverse: cancels a closing or recalculation run. */
  cancel: (recId: number) =>
    send(() => apiClient.post<ApiResponse<unknown>>(`${endpoint}/closings/${recId}/cancel`, {})),
};
