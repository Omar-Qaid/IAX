import { apiClient } from '@core/api/apiClient';
import { ApiError } from '@core/api/apiError';
import type { ApiResponse } from '@core/api/apiResponse';

/** One open sales line of D365 Backorder lines (SalesLineBackOrder). */
export interface SalesLineBackOrderRecord {
  id: number;
  salesId: string;
  lineNum: number;
  requestedShipDate: string;
  confirmedShipDate: string | null;
  custAccount: string;
  customerName: string;
  itemId: string;
  itemName: string;
  salesCategory: string;
  inventSiteId: string;
  inventLocationId: string;
  inventBatchId: string;
  quantity: number;
  salesUnit: string;
  deliverRemainder: number;
  invoiceRemainder: number;
  delivered: number;
  invoiced: number;
  picked: number;
  physicalReserved: number;
  onOrder: number;
  telephone: string;
  email: string;
  contactPersonId: string;
  salesStatus: string;
  documentStatus: string;
  salesType: string;
  deadline: string | null;
}

export const salesLineBackOrderApi = {
  async load(
    backorderDate: string,
    custAccount: string | null,
    signal?: AbortSignal
  ): Promise<SalesLineBackOrderRecord[]> {
    const { data } = await apiClient.get<ApiResponse<SalesLineBackOrderRecord[]>>(
      '/v1/SalesLineBackOrder',
      { params: { backorderDate, custAccount: custAccount || undefined }, signal }
    );
    if (!data.success || !data.data)
      throw new ApiError(data.message || 'Unable to load backorder lines.', 500);
    return data.data;
  },
};
