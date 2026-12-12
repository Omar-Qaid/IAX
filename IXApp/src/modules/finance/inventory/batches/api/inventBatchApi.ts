import { apiDataRequirer } from '@core/api/apiResponseData';
import { ApiError } from '@core/api/apiError';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';

/** D365 InventBatch: a batch number of an item, with its manufacturing and expiration dates. */
export interface InventBatchRecord {
  id: string;
  recId: number;
  inventBatchId: string;
  itemId: string;
  prodDate: string | null;
  expDate: string | null;
}

type InventBatchDto = Omit<InventBatchRecord, 'id'>;

const endpoint = '/v1/InventBatch';
const requireData = apiDataRequirer({ resourceName: 'batch' });
const toRecord = (dto: InventBatchDto): InventBatchRecord => ({ ...dto, id: String(dto.recId) });
const date = (value: string | null) => (value ? value.slice(0, 10) : null);
const payload = (batch: InventBatchRecord) => ({
  inventBatchId: batch.inventBatchId.trim(),
  itemId: batch.itemId.trim(),
  prodDate: date(batch.prodDate),
  expDate: date(batch.expDate),
});

export const inventBatchApi = {
  async list(signal?: AbortSignal): Promise<InventBatchRecord[]> {
    const response = await apiClient.get<ApiResponse<InventBatchDto[]>>(endpoint, { signal });
    return requireData(response.data).map(toRecord);
  },
  async create(batch: InventBatchRecord): Promise<InventBatchRecord> {
    const response = await apiClient.post<ApiResponse<InventBatchDto>>(endpoint, payload(batch));
    return toRecord(requireData(response.data));
  },
  async update(batch: InventBatchRecord): Promise<InventBatchRecord> {
    const response = await apiClient.put<ApiResponse<InventBatchDto>>(
      `${endpoint}/${batch.recId}`,
      payload(batch)
    );
    return toRecord(requireData(response.data));
  },
  async delete(batch: InventBatchRecord): Promise<void> {
    const response = await apiClient.delete<ApiResponse<boolean>>(`${endpoint}/${batch.recId}`);
    if (requireData(response.data) !== true)
      throw new ApiError('The batch could not be deleted.', 400);
  },
};
