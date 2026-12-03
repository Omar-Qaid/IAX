import { apiClient } from '@core/api/apiClient';
import { ApiError } from '@core/api/apiError';
import type { ApiResponse } from '@core/api/apiResponse';
import type { LookupPage } from '@shared/components/lookups/types';
import type {
  ChangePartyAssociationInput,
  PartyAssociation,
  PartyAssociationRole,
  PartyLookupRow,
} from './types';

const resource = (role: PartyAssociationRole) => (role === 'customer' ? 'customers' : 'vendors');
const accountPath = (role: PartyAssociationRole, accountNum: string) => {
  if (!accountNum.trim()) throw new ApiError('An account number is required.', 400);
  return `/v1/party-association/${resource(role)}/${encodeURIComponent(accountNum.trim())}`;
};

/** Change party association endpoints, shared by customers (CustTable) and vendors (VendTable). */
export const changePartyAssociationApi = {
  async get(
    role: PartyAssociationRole,
    accountNum: string,
    signal?: AbortSignal
  ): Promise<PartyAssociation> {
    const { data } = await apiClient.get<ApiResponse<PartyAssociation>>(
      accountPath(role, accountNum),
      { signal }
    );
    if (!data.success || !data.data)
      throw new ApiError(data.message || 'Unable to load the party association.', 500);
    return data.data;
  },

  async parties(
    role: PartyAssociationRole,
    params: { pageNumber: number; pageSize: number; search: string; signal?: AbortSignal }
  ): Promise<LookupPage<PartyLookupRow>> {
    const { data } = await apiClient.get<ApiResponse<LookupPage<PartyLookupRow>>>(
      `/v1/party-association/${resource(role)}/parties`,
      {
        params: {
          pageNumber: params.pageNumber,
          pageSize: params.pageSize,
          search: params.search || undefined,
        },
        signal: params.signal,
      }
    );
    if (!data.success || !data.data)
      throw new ApiError(data.message || 'Unable to load party records.', 500);
    return data.data;
  },

  async change(
    role: PartyAssociationRole,
    accountNum: string,
    input: ChangePartyAssociationInput
  ): Promise<PartyAssociation> {
    const { data } = await apiClient.put<ApiResponse<PartyAssociation>>(
      accountPath(role, accountNum),
      input
    );
    if (!data.success || !data.data)
      throw new ApiError(data.message || 'Unable to change the party association.', 500);
    return data.data;
  },
};
