import { apiDataRequirer } from '@core/api/apiResponseData';
import { ApiError } from '@core/api/apiError';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';

export interface StorageDimensionGroupRecord {
  id: string;
  groupId: string;
  name: string;
  useSite: boolean;
  useWarehouse: boolean;
  useLocation: boolean;
}
export type StorageDimensionGroupInput = Omit<StorageDimensionGroupRecord, 'id'>;
const endpoint = '/v1/EcoResStorageDimensionGroup';
const requireData = apiDataRequirer({
  message: 'Storage dimension group request failed.',
  status: 400,
});
export const storageDimensionGroupApi = {
  async list(signal?: AbortSignal): Promise<StorageDimensionGroupRecord[]> {
    return requireData(
      (await apiClient.get<ApiResponse<StorageDimensionGroupRecord[]>>(endpoint, { signal })).data
    );
  },
  async create(input: StorageDimensionGroupInput): Promise<StorageDimensionGroupRecord> {
    return requireData(
      (await apiClient.post<ApiResponse<StorageDimensionGroupRecord>>(endpoint, input)).data
    );
  },
  async update(
    id: string,
    input: StorageDimensionGroupInput
  ): Promise<StorageDimensionGroupRecord> {
    return requireData(
      (
        await apiClient.put<ApiResponse<StorageDimensionGroupRecord>>(
          `${endpoint}/${encodeURIComponent(id)}`,
          input
        )
      ).data
    );
  },
  async delete(id: string): Promise<void> {
    if (
      requireData(
        (await apiClient.delete<ApiResponse<boolean>>(`${endpoint}/${encodeURIComponent(id)}`)).data
      ) !== true
    )
      throw new ApiError('The storage dimension group could not be deleted.', 400);
  },
};
