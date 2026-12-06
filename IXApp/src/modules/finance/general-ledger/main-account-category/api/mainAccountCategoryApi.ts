import { ApiError } from '@core/api/apiError';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';

/** D365 MainAccountCategory: groups main accounts for financial reporting and analysis. */
export interface MainAccountCategoryRecord {
  id: string;
  recId: number;
  accountCategory: string;
  description: string;
  /** Reference ID, assigned by the server (1001 and up) and read-only. */
  accountCategoryRef: number;
  accountCategoryDisplayOrder: number;
  /** MainAccountType: 1 Asset, 2 Liability, 3 Equity, 4 Revenue, 5 Expense. */
  accountType: number;
  closed: boolean;
}

/** One main account in the "Link main accounts" list of a category. */
export interface MainAccountCategoryLink {
  recId: number;
  mainAccountId: string;
  name: string;
  type: number;
  accountCategoryRef: number;
  accountCategory: string | null;
  linked: boolean;
}

type MainAccountCategoryDto = Omit<MainAccountCategoryRecord, 'id' | 'closed'> & { closed: number };

const endpoint = '/v1/MainAccountCategory';

const requireData = <T>(response: ApiResponse<T>, fallback: string): T => {
  if (!response.success || response.data == null)
    throw new ApiError(response.message || fallback, 500);
  return response.data;
};

const toRecord = (x: MainAccountCategoryDto): MainAccountCategoryRecord => ({
  ...x,
  id: String(x.recId),
  closed: x.closed === 1,
});

const payload = (x: MainAccountCategoryRecord) => ({
  recId: x.recId,
  accountCategory: x.accountCategory.trim(),
  description: x.description.trim(),
  accountCategoryRef: x.accountCategoryRef,
  accountCategoryDisplayOrder: x.accountCategoryDisplayOrder,
  accountType: x.accountType,
  closed: x.closed ? 1 : 0,
});

export const mainAccountCategoryApi = {
  async list(signal?: AbortSignal): Promise<MainAccountCategoryRecord[]> {
    const response = await apiClient.get<ApiResponse<MainAccountCategoryDto[]>>(endpoint, {
      signal,
    });
    return requireData(response.data, 'Unable to load main account categories.')
      .map(toRecord)
      .sort((a, b) => a.accountCategoryRef - b.accountCategoryRef);
  },
  async create(x: MainAccountCategoryRecord): Promise<MainAccountCategoryRecord> {
    const response = await apiClient.post<ApiResponse<MainAccountCategoryDto>>(
      endpoint,
      payload(x)
    );
    return toRecord(requireData(response.data, 'The main account category could not be created.'));
  },
  async update(x: MainAccountCategoryRecord): Promise<MainAccountCategoryRecord> {
    const response = await apiClient.put<ApiResponse<MainAccountCategoryDto>>(
      `${endpoint}/${x.recId}`,
      payload(x)
    );
    return toRecord(requireData(response.data, 'The main account category could not be saved.'));
  },
  async delete(x: MainAccountCategoryRecord): Promise<void> {
    await apiClient.delete<ApiResponse<boolean>>(`${endpoint}/${x.recId}`);
  },
  /** Every main account of the company, flagged Linked when it uses the category. */
  async mainAccounts(recId: number, signal?: AbortSignal): Promise<MainAccountCategoryLink[]> {
    const response = await apiClient.get<ApiResponse<MainAccountCategoryLink[]>>(
      `${endpoint}/${recId}/main-accounts`,
      { signal }
    );
    return requireData(response.data, 'Unable to load the main accounts.');
  },
  /** Saves the selection: exactly these main accounts use the category afterwards. */
  async linkMainAccounts(
    recId: number,
    mainAccountRecIds: number[]
  ): Promise<MainAccountCategoryLink[]> {
    const response = await apiClient.put<ApiResponse<MainAccountCategoryLink[]>>(
      `${endpoint}/${recId}/main-accounts`,
      { mainAccountRecIds }
    );
    return requireData(response.data, 'The main accounts could not be linked.');
  },
};
