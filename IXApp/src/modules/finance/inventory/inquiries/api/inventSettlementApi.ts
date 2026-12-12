import { apiDataRequirer } from '@core/api/apiResponseData';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';

/** One D365 InventSettlement row: what an inventory close or recalculation settled and adjusted. */
export interface InventSettlementRecord {
  recId: number;
  transRecId: number;
  itemId: string;
  itemGroupId: string;
  inventTransId: string;
  settleTransId: string;
  reference: string;
  referenceNumber: string;
  transDate: string;
  voucher: string;
  qtySettled: number;
  costAmountSettled: number;
  costAmountAdjustment: number;
  settleType: string;
  settleModel: string;
  balanceSheetLedgerDimension: number;
  operationsLedgerDimension: number;
  posted: boolean;
  cancelled: boolean;
}

/** The settlements of one inventory transaction, or of one closing or recalculation voucher. */
export type InventSettlementScope = { transRecId: number } | { voucher: string };

const requireData = apiDataRequirer({ resourceName: 'settlements' });

export const inventSettlementApi = {
  async inquiry(
    scope: InventSettlementScope,
    signal?: AbortSignal
  ): Promise<InventSettlementRecord[]> {
    const response = await apiClient.get<ApiResponse<InventSettlementRecord[]>>(
      '/v1/InventSettlement/inquiry',
      { params: scope, signal }
    );
    return requireData(response.data);
  },
};
