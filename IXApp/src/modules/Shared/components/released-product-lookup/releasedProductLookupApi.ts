import { requireApiData } from '@core/api/apiResponseData';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';
import type { LookupPage } from '@shared/components/lookups/types';
import type { ReleasedProductLookupRow } from './types';

/** Released products of the current company, a page at a time, searched by item number or name. */
export async function fetchReleasedProductLookupPage(params: {
  pageNumber: number;
  pageSize: number;
  search: string;
  signal?: AbortSignal;
}): Promise<LookupPage<ReleasedProductLookupRow>> {
  const { signal, ...query } = params;
  const { data } = await apiClient.get<ApiResponse<LookupPage<ReleasedProductLookupRow>>>(
    '/v1/SalesTable/items',
    { params: query, signal }
  );
  return requireApiData(data, { message: 'Unable to load released products.' });
}
