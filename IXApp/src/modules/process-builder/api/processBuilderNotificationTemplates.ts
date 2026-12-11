import { requireApiArray } from '@core/api/apiResponseData';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';

export interface BuilderNotificationTemplate {
  recId: number;
  code: string;
  name: string;
  isActive: boolean;
}

export async function loadBuilderNotificationTemplates(
  signal?: AbortSignal
): Promise<BuilderNotificationTemplate[]> {
  const response = await apiClient.get<ApiResponse<BuilderNotificationTemplate[]>>(
    '/v1/SysNotificationTemplate',
    { signal }
  );
  return requireApiArray(response.data, {
    message: 'Unable to load notification templates.',
  });
}
