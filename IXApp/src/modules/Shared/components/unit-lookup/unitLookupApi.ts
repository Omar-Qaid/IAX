import { apiClient } from '@core/api/apiClient';
import { requireApiData } from '@core/api/apiResponseData';
import type { ApiResponse } from '@core/api/apiResponse';
import type { FetchPageFn, LookupOption, LookupPage } from '@shared/components/lookups/types';

/** Units of measure, a page at a time, searched by symbol. */
export const fetchUnitLookupPage: FetchPageFn<LookupOption> = async ({ signal, ...params }) => {
  const { data } = await apiClient.get<ApiResponse<LookupPage<{ symbol: string }>>>(
    '/v1/SalesTable/units',
    { params, signal }
  );
  const page = requireApiData(data, { message: 'Unable to load units.' });
  return {
    ...page,
    data: page.data.map((unit) => ({ id: unit.symbol, code: unit.symbol, name: unit.symbol })),
  };
};
