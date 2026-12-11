import { apiClient } from '@core/api/apiClient';
import { ApiError } from '@core/api/apiError';
import type { ApiResponse } from '@core/api/apiResponse';
import { requireApiData } from '@core/api/apiResponseData';

/** D365 SalesParameters: basic sales defaults, one row per company. */
export interface SalesParametersRecord extends Record<string, unknown> {
  recId: number;
  dataAreaId: string;
  salesType: number;
  /** D365 PriceDateType: 0 Today, 1 Delivery date. */
  priceDateType: number;
}
/** Sales order (SalesType.Sales): the order type a row created here starts with. */
const SALES_TYPE_SALES = 3;
const endpoint = '/v1/SalesParameters';

export const salesParametersApi = {
  async get(company: string, signal?: AbortSignal): Promise<SalesParametersRecord | null> {
    const response = await apiClient.get<ApiResponse<SalesParametersRecord[]>>(endpoint, {
      signal,
      headers: { 'X-Company': company },
    });
    const rows = requireApiData(response.data, 'sales parameters');
    if (!Array.isArray(rows)) throw new ApiError('Invalid sales parameters response.', 500);
    const matches = rows.filter((row) => row.dataAreaId?.toLowerCase() === company.toLowerCase());
    if (matches.length > 1)
      throw new ApiError('Multiple sales parameter records exist for this company.', 500);
    return matches[0] ?? null;
  },
  /** Updates the company's row, or creates it when the company has none yet. */
  async savePriceDateType(
    company: string,
    record: SalesParametersRecord | null,
    priceDateType: number
  ): Promise<SalesParametersRecord> {
    const headers = { 'X-Company': company };
    const response = record
      ? await apiClient.put<ApiResponse<SalesParametersRecord>>(
          `${endpoint}/${record.recId}`,
          { ...record, priceDateType },
          { headers }
        )
      : await apiClient.post<ApiResponse<SalesParametersRecord>>(
          endpoint,
          { salesType: SALES_TYPE_SALES, priceDateType },
          { headers }
        );
    return requireApiData(response.data, 'sales parameters');
  },
};
