import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@core/api/apiClient';
import { ApiError } from '@core/api/apiError';
import type { ApiResponse } from '@core/api/apiResponse';
import { useCompanyStore } from '@core/company/useCompanyStore';
import type { SiteWarehouseOptions } from './types';

/** Sites and warehouses (with their site) of the current company. */
export async function fetchSiteWarehouseOptions(
  signal?: AbortSignal
): Promise<SiteWarehouseOptions> {
  const { data } = await apiClient.get<ApiResponse<SiteWarehouseOptions>>(
    '/v1/SalesTable/inventory-dimensions',
    { signal }
  );
  if (!data.success || !data.data)
    throw new ApiError(data.message || 'Unable to load sites and warehouses.', 500);
  return data.data;
}

/** The company's sites and warehouses, cached for five minutes and shared by every line grid. */
export function useSiteWarehouseOptions(enabled = true) {
  const company = useCompanyStore((state) => state.currentCompany);
  return useQuery({
    queryKey: ['site-warehouse-lookup', company],
    queryFn: ({ signal }) => fetchSiteWarehouseOptions(signal),
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

/** Whether the warehouse belongs to the site (no warehouse or no site is always valid). */
export function warehouseInSite(
  options: SiteWarehouseOptions | undefined,
  warehouseId: string | null | undefined,
  siteId: string | null | undefined
): boolean {
  if (!warehouseId || !siteId || !options) return true;
  return options.warehouses.some((x) => x.id === warehouseId && x.siteId === siteId);
}
