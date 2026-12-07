import { apiClient } from '@core/api/apiClient';
import { ApiError } from '@core/api/apiError';
import type { ApiResponse } from '@core/api/apiResponse';
import type { FetchPageFn, LookupOption, LookupPage } from '@shared/components/lookups/types';

/** Units of measure, a page at a time, searched by symbol. */
export const fetchUnitLookupPage: FetchPageFn<LookupOption> = async ({ signal, ...params }) => {
  const { data } = await apiClient.get<ApiResponse<LookupPage<{ symbol: string }>>>(
    '/v1/SalesTable/units',
    { params, signal }
  );
  if (!data.success || !data.data) throw new ApiError(data.message || 'Unable to load units.', 500);
  return {
    ...data.data,
    data: data.data.data.map((unit) => ({ id: unit.symbol, code: unit.symbol, name: unit.symbol })),
  };
};
