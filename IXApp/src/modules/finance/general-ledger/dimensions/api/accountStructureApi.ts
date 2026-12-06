import { apiClient } from '@core/api/apiClient';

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

export const accountStructureApi = {
  async list(signal?: AbortSignal): Promise<AccountStructureRecord[]> {
    return (await apiClient.get<Omit<AccountStructureRecord, 'id'>[]>(endpoint, { signal })).data.map(
      withId
    );
  },
  /** Creates a draft; it constrains nothing until it is activated. */
  async create(input: {
    name: string;
    description: string;
    segments: Array<{ dimension: string; allowedValues: string }>;
  }): Promise<AccountStructureRecord> {
    return withId((await apiClient.post(endpoint, input)).data);
  },
  async activate(name: string): Promise<AccountStructureRecord> {
    return withId((await apiClient.post(`${named(name)}/activate`)).data);
  },
  async assignToLedger(name: string): Promise<AccountStructureRecord> {
    return withId((await apiClient.post(`${named(name)}/assign-to-ledger`)).data);
  },
  async removeFromLedger(name: string): Promise<AccountStructureRecord> {
    return withId((await apiClient.post(`${named(name)}/remove-from-ledger`)).data);
  },
};
