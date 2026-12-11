import { apiClient } from '@core/api/apiClient';
import { ApiError } from '@core/api/apiError';
import type { ApiResponse } from '@core/api/apiResponse';
import type { FetchPageFn, LookupOption, LookupPage } from '@shared/components/lookups/types';

/**
 * Ledger accounts (DimensionAttributeValueCombination) of the current company, a page at a time,
 * searched by main account or display value. `id` is the ledger dimension RecId lines store.
 */
export const fetchLedgerAccountLookupPage: FetchPageFn<LookupOption> = async ({
  signal,
  ...params
}) => {
  const { data } = await apiClient.get<ApiResponse<LookupPage<LookupOption>>>(
    '/v1/SalesTable/ledger-dimensions',
    { params, signal }
  );
  if (!data.success || !data.data)
    throw new ApiError(data.message || 'Unable to load ledger accounts.', 500);
  return data.data;
};
