import { ApiError } from '@core/api/apiError';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';

/** D365 LedgerChartOfAccounts: a chart of accounts and its optional main account mask. */
export interface LedgerChartOfAccountsRecord {
  id: string;
  recId: number;
  name: string;
  description: string;
  /** '#' is a digit, '&' a letter; any other character must appear as is. */
  mainAccountFormatMask: string;
}

type LedgerChartOfAccountsDto = Omit<LedgerChartOfAccountsRecord, 'id'>;

const endpoint = '/v1/LedgerChartOfAccounts';

const requireData = <T>(response: ApiResponse<T>, fallback: string): T => {
  if (!response.success || response.data == null)
    throw new ApiError(response.message || fallback, 500);
  return response.data;
};

const toRecord = (x: LedgerChartOfAccountsDto): LedgerChartOfAccountsRecord => ({
  ...x,
  id: String(x.recId),
  description: x.description ?? '',
  mainAccountFormatMask: x.mainAccountFormatMask ?? '',
});

const payload = (x: LedgerChartOfAccountsRecord): LedgerChartOfAccountsDto => ({
  recId: x.recId,
  name: x.name.trim(),
  description: x.description.trim(),
  mainAccountFormatMask: x.mainAccountFormatMask.trim(),
});

/** Mirrors the server: true when the value fits the mask, or when there is no mask. */
export function matchesMainAccountMask(value: string, mask: string): boolean {
  if (!mask) return true;
  if (value.length !== mask.length) return false;
  return [...mask].every((maskChar, index) => {
    const char = value[index] ?? '';
    if (maskChar === '#') return /\d/.test(char);
    if (maskChar === '&') return /\p{L}/u.test(char);
    return char.toUpperCase() === maskChar.toUpperCase();
  });
}

export const ledgerChartOfAccountsApi = {
  async list(signal?: AbortSignal): Promise<LedgerChartOfAccountsRecord[]> {
    const response = await apiClient.get<ApiResponse<LedgerChartOfAccountsDto[]>>(endpoint, {
      signal,
    });
    return requireData(response.data, 'Unable to load the charts of accounts.')
      .map(toRecord)
      .sort((a, b) => a.name.localeCompare(b.name));
  },
  async create(x: LedgerChartOfAccountsRecord): Promise<LedgerChartOfAccountsRecord> {
    const response = await apiClient.post<ApiResponse<LedgerChartOfAccountsDto>>(
      endpoint,
      payload(x)
    );
    return toRecord(requireData(response.data, 'The chart of accounts could not be created.'));
  },
  async update(x: LedgerChartOfAccountsRecord): Promise<LedgerChartOfAccountsRecord> {
    const response = await apiClient.put<ApiResponse<LedgerChartOfAccountsDto>>(
      `${endpoint}/${x.recId}`,
      payload(x)
    );
    return toRecord(requireData(response.data, 'The chart of accounts could not be saved.'));
  },
  async delete(x: LedgerChartOfAccountsRecord): Promise<void> {
    const response = await apiClient.delete<ApiResponse<boolean>>(`${endpoint}/${x.recId}`);
    if (!response.data.success)
      throw new ApiError(
        response.data.message || 'The chart of accounts could not be deleted.',
        500
      );
  },
};
