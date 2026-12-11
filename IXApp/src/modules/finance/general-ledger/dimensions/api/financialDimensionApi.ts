import { apiClient } from '@core/api/apiClient';
import { apiDataRequirer } from '@core/api/apiResponseData';
import type { ApiResponse } from '@core/api/apiResponse';

/** A financial dimension (DimensionAttribute). */
export interface FinancialDimensionRecord {
  id: string;
  recId: number;
  name: string;
  reportColumnName: string;
  /** True for "< Custom dimension >": values are entered by hand. */
  isCustom: boolean;
  /** The backing table of a non-custom dimension. */
  useValuesFrom: string;
  copyValuesOnCreate: boolean;
  valueCount: number;
  /** Used by an account structure or a dimension set. */
  inUse: boolean;
}

/** A value of a financial dimension (DimensionAttributeValue) with its description. */
export interface FinancialDimensionValueRecord {
  id: string;
  recId: number;
  dimensionAttribute: number;
  displayValue: string;
  description: string;
  activeFrom: string | null;
  activeTo: string | null;
  isSuspended: boolean;
  isBlockedForManualEntry: boolean;
  isTotal: boolean;
  groupDimension: string;
}

/** A financial dimension set: the dimensions balances are summarized by, in order. */
export interface FinancialDimensionSetRecord {
  id: string;
  recId: number;
  name: string;
  description: string;
  dimensions: string[];
}

/** The main account takes this name in account structures and dimension sets. */
export const MAIN_ACCOUNT_DIMENSION = 'MainAccount';

const dimensions = '/v1/FinancialDimension';
const sets = '/v1/FinancialDimensionSet';
const withId = <T extends { recId: number }>(row: T) => ({ ...row, id: String(row.recId) });

const dimensionInput = (x: FinancialDimensionRecord) => ({
  name: x.name.trim(),
  reportColumnName: x.reportColumnName.trim(),
  copyValuesOnCreate: x.copyValuesOnCreate,
});
const valueInput = (x: FinancialDimensionValueRecord) => ({
  displayValue: x.displayValue.trim(),
  description: x.description.trim(),
  activeFrom: x.activeFrom || null,
  activeTo: x.activeTo || null,
  isSuspended: x.isSuspended,
  isBlockedForManualEntry: x.isBlockedForManualEntry,
  isTotal: x.isTotal,
  groupDimension: x.groupDimension.trim(),
});
const setInput = (x: FinancialDimensionSetRecord) => ({
  name: x.name.trim(),
  description: x.description.trim(),
  dimensions: x.dimensions,
});

type NewDimension = Omit<FinancialDimensionRecord, 'id'>;
type NewDimensionValue = Omit<FinancialDimensionValueRecord, 'id'>;
type NewDimensionSet = Omit<FinancialDimensionSetRecord, 'id'>;

const requireDimension = apiDataRequirer({ resourceName: 'financial dimension' });
const requireSet = apiDataRequirer({ resourceName: 'financial dimension set' });

export const financialDimensionApi = {
  async list(signal?: AbortSignal): Promise<FinancialDimensionRecord[]> {
    const { data } = await apiClient.get<ApiResponse<NewDimension[]>>(dimensions, { signal });
    return requireDimension.array(data).map(withId);
  },
  async create(x: FinancialDimensionRecord): Promise<FinancialDimensionRecord> {
    const { data } = await apiClient.post<ApiResponse<NewDimension>>(dimensions, dimensionInput(x));
    return withId(requireDimension(data));
  },
  async update(x: FinancialDimensionRecord): Promise<FinancialDimensionRecord> {
    const { data } = await apiClient.put<ApiResponse<NewDimension>>(
      `${dimensions}/${x.recId}`,
      dimensionInput(x)
    );
    return withId(requireDimension(data));
  },
  async delete(x: FinancialDimensionRecord): Promise<void> {
    await apiClient.delete(`${dimensions}/${x.recId}`);
  },
  async values(dimension: number, signal?: AbortSignal): Promise<FinancialDimensionValueRecord[]> {
    const { data } = await apiClient.get<ApiResponse<NewDimensionValue[]>>(
      `${dimensions}/${dimension}/values`,
      { signal }
    );
    return requireDimension.array(data).map(withId);
  },
  async createValue(x: FinancialDimensionValueRecord): Promise<FinancialDimensionValueRecord> {
    const { data } = await apiClient.post<ApiResponse<NewDimensionValue>>(
      `${dimensions}/${x.dimensionAttribute}/values`,
      valueInput(x)
    );
    return withId(requireDimension(data));
  },
  async updateValue(x: FinancialDimensionValueRecord): Promise<FinancialDimensionValueRecord> {
    const { data } = await apiClient.put<ApiResponse<NewDimensionValue>>(
      `${dimensions}/values/${x.recId}`,
      valueInput(x)
    );
    return withId(requireDimension(data));
  },
  async deleteValue(x: FinancialDimensionValueRecord): Promise<void> {
    await apiClient.delete(`${dimensions}/values/${x.recId}`);
  },
};

export const financialDimensionSetApi = {
  async list(signal?: AbortSignal): Promise<FinancialDimensionSetRecord[]> {
    const { data } = await apiClient.get<ApiResponse<NewDimensionSet[]>>(sets, { signal });
    return requireSet.array(data).map(withId);
  },
  async create(x: FinancialDimensionSetRecord): Promise<FinancialDimensionSetRecord> {
    const { data } = await apiClient.post<ApiResponse<NewDimensionSet>>(sets, setInput(x));
    return withId(requireSet(data));
  },
  async update(x: FinancialDimensionSetRecord): Promise<FinancialDimensionSetRecord> {
    const { data } = await apiClient.put<ApiResponse<NewDimensionSet>>(
      `${sets}/${x.recId}`,
      setInput(x)
    );
    return withId(requireSet(data));
  },
  async delete(x: FinancialDimensionSetRecord): Promise<void> {
    await apiClient.delete(`${sets}/${x.recId}`);
  },
};
