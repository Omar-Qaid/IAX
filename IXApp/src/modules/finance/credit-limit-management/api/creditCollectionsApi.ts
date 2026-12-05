import { apiClient } from '@core/api/apiClient';

export interface CreditCollectionRow {
  id: string;
  recId: number;
  [field: string]: string | number;
}
export type CreditCollectionResource = 'holds' | 'adjustments' | 'groups' | 'reasons';
export const creditCollectionsApi = {
  async list(
    resource: CreditCollectionResource,
    signal?: AbortSignal
  ): Promise<CreditCollectionRow[]> {
    const response = await apiClient.get<Omit<CreditCollectionRow, 'id'>[]>(
      `/v1/CreditLimitManagement/${resource}`,
      { signal }
    );
    return response.data.map((row) => ({
      ...row,
      recId: Number(row.recId),
      id: String(row.recId),
    }));
  },
  async lines(journalId: string, signal?: AbortSignal): Promise<CreditCollectionRow[]> {
    const response = await apiClient.get<Omit<CreditCollectionRow, 'id'>[]>(
      `/v1/CreditLimitManagement/adjustments/${encodeURIComponent(journalId)}/lines`,
      { signal }
    );
    return response.data.map((row) => ({
      ...row,
      recId: Number(row.recId),
      id: String(row.recId),
    }));
  },
};
