import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';
import { apiDataRequirer } from '@core/api/apiResponseData';

export interface CreditCollectionRow {
  id: string;
  recId: number;
  [field: string]: string | number;
}
export type CreditCollectionResource = 'holds' | 'adjustments' | 'groups' | 'reasons';
const requireRows = apiDataRequirer({ resourceName: 'credit collections' });
export const creditCollectionsApi = {
  async list(
    resource: CreditCollectionResource,
    signal?: AbortSignal
  ): Promise<CreditCollectionRow[]> {
    const response = await apiClient.get<ApiResponse<Omit<CreditCollectionRow, 'id'>[]>>(
      `/v1/CreditLimitManagement/${resource}`,
      { signal }
    );
    return requireRows.array(response.data).map((row) => ({
      ...row,
      recId: Number(row.recId),
      id: String(row.recId),
    }));
  },
  async lines(journalId: string, signal?: AbortSignal): Promise<CreditCollectionRow[]> {
    const response = await apiClient.get<ApiResponse<Omit<CreditCollectionRow, 'id'>[]>>(
      `/v1/CreditLimitManagement/adjustments/${encodeURIComponent(journalId)}/lines`,
      { signal }
    );
    return requireRows.array(response.data).map((row) => ({
      ...row,
      recId: Number(row.recId),
      id: String(row.recId),
    }));
  },
};
