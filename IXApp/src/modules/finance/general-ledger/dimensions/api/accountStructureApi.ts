import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';
import { apiDataRequirer } from '@core/api/apiResponseData';

/**
 * One segment of an account structure and its allowed values, written as the account structure
 * page writes them: semicolon separated, `..` for a range, `*` for any value, `""` for blank.
 */
export interface AccountStructureSegment {
  level: number;
  dimension: string;
  allowedValues: string;
  allowsBlank: boolean;
}

/** An account structure (DimensionHierarchy of type AccountStructure). */
export interface AccountStructureRecord {
  id: string;
  recId: number;
  name: string;
  description: string;
  isDraft: boolean;
  isAssignedToLedger: boolean;
  segments: AccountStructureSegment[];
}

const endpoint = '/v1/AccountStructure';
const withId = (row: Omit<AccountStructureRecord, 'id'>): AccountStructureRecord => ({
  ...row,
  id: String(row.recId),
});
const named = (name: string) => `${endpoint}/${encodeURIComponent(name)}`;
const requireStructure = apiDataRequirer({ resourceName: 'account structure' });

type StructureResponse = ApiResponse<Omit<AccountStructureRecord, 'id'>>;

/** Posts a lifecycle action on one structure and returns the structure as it now stands. */
async function transition(name: string, action: string): Promise<AccountStructureRecord> {
  const { data } = await apiClient.post<StructureResponse>(`${named(name)}/${action}`);
  return withId(requireStructure(data));
}

export const accountStructureApi = {
  async list(signal?: AbortSignal): Promise<AccountStructureRecord[]> {
    const { data } = await apiClient.get<ApiResponse<Omit<AccountStructureRecord, 'id'>[]>>(
      endpoint,
      { signal }
    );
    return requireStructure.array(data).map(withId);
  },
  /** Creates a draft; it constrains nothing until it is activated. */
  async create(input: {
    name: string;
    description: string;
    segments: Array<{ dimension: string; allowedValues: string }>;
  }): Promise<AccountStructureRecord> {
    const { data } = await apiClient.post<StructureResponse>(endpoint, input);
    return withId(requireStructure(data));
  },
  activate: (name: string) => transition(name, 'activate'),
  assignToLedger: (name: string) => transition(name, 'assign-to-ledger'),
  removeFromLedger: (name: string) => transition(name, 'remove-from-ledger'),
};
