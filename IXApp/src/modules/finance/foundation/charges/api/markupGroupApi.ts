import { ApiError } from '@core/api/apiError';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';

/** D365 MarkupModuleType values a charges group belongs to. */
export const MARKUP_GROUP_MODULE = { customer: 1, vendor: 2, inventory: 4 } as const;
export type MarkupGroupModule = keyof typeof MARKUP_GROUP_MODULE;

export interface MarkupGroupRecord {
  id: string;
  recId: number;
  moduleType: number;
  groupId: string;
  txt: string;
}

const endpoint = '/v1/MarkupGroup';
const requireData = <T>(response: ApiResponse<T>): T => {
  if (!response.success || response.data == null)
    throw new ApiError(response.message || 'The charges group response did not contain data.', 500);
  return response.data;
};
const toRecord = (dto: Omit<MarkupGroupRecord, 'id'>): MarkupGroupRecord => ({
  ...dto,
  id: String(dto.recId),
});
const toDto = ({ id: _id, ...record }: MarkupGroupRecord) => ({
  ...record,
  groupId: record.groupId.trim(),
  txt: record.txt.trim(),
});

export const markupGroupApi = {
  async list(signal?: AbortSignal): Promise<MarkupGroupRecord[]> {
    const response = await apiClient.get<ApiResponse<Array<Omit<MarkupGroupRecord, 'id'>>>>(
      endpoint,
      { signal }
    );
    return requireData(response.data).map(toRecord);
  },
  async create(record: MarkupGroupRecord): Promise<MarkupGroupRecord> {
    const response = await apiClient.post<ApiResponse<Omit<MarkupGroupRecord, 'id'>>>(
      endpoint,
      toDto(record)
    );
    return toRecord(requireData(response.data));
  },
  async update(record: MarkupGroupRecord): Promise<MarkupGroupRecord> {
    const response = await apiClient.put<ApiResponse<Omit<MarkupGroupRecord, 'id'>>>(
      `${endpoint}/${record.recId}`,
      toDto(record)
    );
    return toRecord(requireData(response.data));
  },
  async delete(record: MarkupGroupRecord): Promise<void> {
    requireData((await apiClient.delete<ApiResponse<boolean>>(`${endpoint}/${record.recId}`)).data);
  },
};
