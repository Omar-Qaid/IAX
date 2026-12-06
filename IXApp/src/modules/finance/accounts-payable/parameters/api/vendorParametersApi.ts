import { apiClient } from '@core/api/apiClient';
import { ApiError } from '@core/api/apiError';
import type { ApiResponse } from '@core/api/apiResponse';
import { requireApiData } from '@core/api/apiResponseData';

export interface VendorParameters extends Record<string, unknown> {
  recId: number;
  key: number;
  dataAreaId: string;
}
export const vendorParameterFlags = [
  'mandatoryTaxGroup',
  'postPackingSlip',
  'useInvoiceMatching',
  'useTotalPriceMatching',
  'matchingPolicyAllowOverride',
  'useExtendedPriceMatching',
] as const;
export const vendorParameterNumbers = [
  'checkInvoice',
  'matchingPolicy',
  'totalPriceTolerancePercentage',
  'extendedPriceTolerancePercentage',
  'extendedPriceToleranceAmount',
] as const;
export const vendorParameterTexts = ['postingProfile', 'advancePostingProfile'] as const;
type Values = Record<string, string | number | boolean>;
/**
 * D365 General-tab settings this system has no engine for. They show the behaviour the system
 * actually has and are never sent to the server.
 */
export const VENDOR_PARAMETER_READ_ONLY_VALUES: Values = {
  markPoNotCalculated: false,
  exchangeRateDate: 'postingDate',
  oneTimeVendorAccount: '',
  taxExemptNumberRequirement: 'none',
  defaultVendTransFilter: 'all',
  preventDuplicateFederalTaxIds: false,
  requireSwiftIban: false,
  preventCopyingRegistrationNumber: false,
};
export const vendorParameterValues = (record: VendorParameters): Values => ({
  ...Object.fromEntries(
    vendorParameterFlags.map((name) => [name, Number(record[name] ?? 0) === 1])
  ),
  ...Object.fromEntries(vendorParameterNumbers.map((name) => [name, Number(record[name] ?? 0)])),
  ...Object.fromEntries(vendorParameterTexts.map((name) => [name, String(record[name] ?? '')])),
});
const endpoint = '/v1/VendParameters';
export const vendorParametersApi = {
  async get(company: string, signal?: AbortSignal): Promise<VendorParameters | null> {
    const response = await apiClient.get<ApiResponse<VendorParameters[]>>(endpoint, {
      signal,
      headers: { 'X-Company': company },
    });
    const rows = requireApiData(response.data, 'vendor parameters');
    if (!Array.isArray(rows)) throw new ApiError('Invalid vendor parameters response.', 500);
    const matches = rows.filter(
      (row) => row.key === 0 && row.dataAreaId?.toLowerCase() === company.toLowerCase()
    );
    if (matches.length > 1)
      throw new ApiError('Multiple vendor parameter records exist for this company.', 500);
    const record = matches[0] ?? null;
    if (record && (!Number.isSafeInteger(record.recId) || record.recId <= 0))
      throw new ApiError('Invalid vendor parameter record.', 500);
    return record;
  },
  async save(record: VendorParameters, values: Values): Promise<VendorParameters> {
    const payload = { ...record };
    for (const name of vendorParameterFlags) payload[name] = values[name] ? 1 : 0;
    for (const name of vendorParameterNumbers) payload[name] = Number(values[name] ?? 0);
    for (const name of vendorParameterTexts) payload[name] = String(values[name] ?? '');
    const response = await apiClient.put<ApiResponse<VendorParameters>>(
      `${endpoint}/${record.recId}`,
      payload,
      { headers: { 'X-Company': record.dataAreaId } }
    );
    const saved = requireApiData(response.data, 'vendor parameters');
    if (
      saved.recId !== record.recId ||
      saved.key !== record.key ||
      saved.dataAreaId?.toLowerCase() !== record.dataAreaId.toLowerCase()
    )
      throw new ApiError('Invalid vendor parameters save response.', 500);
    return saved;
  },
};
