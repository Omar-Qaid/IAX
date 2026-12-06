import { ApiError } from '@core/api/apiError';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';

export interface InventOnHandRecord {
  id: string;
  recId: number;
  itemNumber: string;
  productName: string;
  inventoryUnit: string;
  inventDimId: string;
  site: string;
  warehouse: string;
  inventoryStatusId: string;
  inventoryStatusBlocked: boolean;
  physicalInventory: number;
  physicalReserved: number;
  availablePhysical: number;
  orderedReceipts: number;
  orderedIssues: number;
  availableOrdered: number;
  postedValue: number;
  physicalValue: number;
}

export interface InventOnHandPage {
  page: number;
  pageSize: number;
  totalCount: number;
  rows: InventOnHandRecord[];
}

export interface InventOnHandFilters {
  itemId: string;
  itemGroupId: string;
  siteId: string;
  warehouseId: string;
  includeZero: boolean;
}

/** One row of the D365 On-hand list, summed over the dimensions that are not displayed. */
export interface InventOnHandListRow {
  id: string;
  itemNumber: string;
  productName: string;
  searchName: string;
  site: string;
  warehouse: string;
  location: string;
  batchNumber: string;
  serialNumber: string;
  inventoryStatus: string;
  licensePlate: string;
  physicalInventory: number;
  physicalReserved: number;
  availablePhysical: number;
  orderedInTotal: number;
  onOrder: number;
  orderedReserved: number;
  availableForReservation: number;
  totalAvailable: number;
  inventoryUnit: string;
  productIdentification: string;
}

export interface InventOnHandListQuery {
  dimensions: string[];
  closedTransactions: boolean;
}

export const inventOnHandApi = {
  async onHandList(
    query: InventOnHandListQuery,
    signal?: AbortSignal
  ): Promise<InventOnHandListRow[]> {
    const response = await apiClient.get<ApiResponse<InventOnHandListRow[]>>(
      '/v1/InventOnHand/list',
      {
        params: {
          dimensions: query.dimensions.join(','),
          closedTransactions: query.closedTransactions,
        },
        signal,
      }
    );
    if (!response.data.success || !Array.isArray(response.data.data)) {
      throw new ApiError(
        response.data.message || 'The on-hand list response did not contain data.',
        500
      );
    }
    return response.data.data;
  },
  async page(
    filters: InventOnHandFilters,
    page: number,
    pageSize: number,
    signal?: AbortSignal
  ): Promise<InventOnHandPage> {
    const response = await apiClient.get<ApiResponse<InventOnHandPage>>('/v1/InventOnHand/paged', {
      params: { ...filters, page, pageSize },
      signal,
    });
    const result = response.data.data;
    if (!response.data.success || !result || !Array.isArray(result.rows)) {
      throw new ApiError(
        response.data.message || 'The on-hand inventory response did not contain a page.',
        500
      );
    }
    return result;
  },
  async list(signal?: AbortSignal): Promise<InventOnHandRecord[]> {
    const response = await apiClient.get<ApiResponse<InventOnHandRecord[]>>('/v1/InventOnHand', {
      signal,
    });
    if (!response.data.success || !Array.isArray(response.data.data)) {
      throw new ApiError(
        response.data.message || 'The on-hand inventory response did not contain data.',
        500
      );
    }
    return response.data.data;
  },
};
