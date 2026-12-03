import { ApiError } from '@core/api/apiError';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';

/** D365 ReasonTable: financial reason codes and the areas each may be used for. */
export interface ReasonTableRecord {
  id: string;
  recId: number;
  reason: string;
  description: string;
  ledger: boolean;
  cust: boolean;
  vend: boolean;
  bank: boolean;
}
type ReasonTableDto = Omit<ReasonTableRecord, 'id' | 'ledger' | 'cust' | 'vend' | 'bank'> & {
  ledger: number;
  cust: number;
  vend: number;
  bank: number;
};
const endpoint = '/v1/ReasonTable';
const requireData = <T>(response: ApiResponse<T>): T => {
  if (!response.success || response.data == null)
    throw new ApiError(response.message || 'The reason code response did not contain data.', 500);
  return response.data;
};
const toRecord = (x: ReasonTableDto): ReasonTableRecord => ({
  ...x,
  id: String(x.recId),
  ledger: x.ledger === 1,
  cust: x.cust === 1,
  vend: x.vend === 1,
  bank: x.bank === 1,
});
const payload = (x: ReasonTableRecord) => ({
  recId: x.recId,
  reason: x.reason.trim(),
  description: x.description.trim(),
  ledger: x.ledger ? 1 : 0,
  cust: x.cust ? 1 : 0,
  vend: x.vend ? 1 : 0,
  bank: x.bank ? 1 : 0,
  asset: 0,
});
export const reasonTableApi = {
  async list(signal?: AbortSignal): Promise<ReasonTableRecord[]> {
    const response = await apiClient.get<ApiResponse<ReasonTableDto[]>>(endpoint, { signal });
    return requireData(response.data).map(toRecord);
  },
  async create(x: ReasonTableRecord): Promise<ReasonTableRecord> {
    const response = await apiClient.post<ApiResponse<ReasonTableDto>>(endpoint, payload(x));
    return toRecord(requireData(response.data));
  },
  async update(x: ReasonTableRecord): Promise<ReasonTableRecord> {
    const response = await apiClient.put<ApiResponse<ReasonTableDto>>(
      `${endpoint}/${x.recId}`,
      payload(x)
    );
    return toRecord(requireData(response.data));
  },
  async delete(x: ReasonTableRecord): Promise<void> {
    await apiClient.delete<ApiResponse<boolean>>(`${endpoint}/${x.recId}`);
  },
};
