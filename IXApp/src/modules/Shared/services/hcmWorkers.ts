import { ApiError } from '@core/api/apiError';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';

export interface HcmWorkerDto {
  recId: number;
  personnelNumber: string;
  person: number;
  name?: string | null;
  nameAlias?: string | null;
  occupationId: number;
  occupationName?: string | null;
  managerWorkerId?: number | null;
  departmentId?: number | null;
  showroomId?: number | null;
  genderId: number;
  genderName?: string | null;
  nationalityId: number;
  nationalityName?: string | null;
  hireDate: string | null;
  birthDate: string | null;
  userId?: string | null;
  isActive: boolean;
}

export interface HcmWorkerRecord extends Omit<HcmWorkerDto, 'recId'> {
  id: string;
  recordId: number;
}

export const toHcmWorkerRecord = ({ recId, ...dto }: HcmWorkerDto): HcmWorkerRecord => {
  if (!Number.isSafeInteger(recId) || recId <= 0) {
    throw new ApiError('The worker response contained an invalid record identifier.', 500);
  }

  return {
    ...dto,
    id: String(recId),
    recordId: recId,
  };
};

export async function listHcmWorkers(signal?: AbortSignal): Promise<HcmWorkerRecord[]> {
  const response = await apiClient.get<ApiResponse<HcmWorkerDto[]>>('/v1/HcmWorker', { signal });
  if (!response.data.success || response.data.data == null) {
    throw new ApiError(response.data.message || 'The worker response did not contain data.', 500);
  }
  return response.data.data.map(toHcmWorkerRecord);
}
