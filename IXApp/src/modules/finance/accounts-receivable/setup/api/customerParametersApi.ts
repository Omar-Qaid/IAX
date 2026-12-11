import { apiClient } from '@core/api/apiClient';
import { ApiError } from '@core/api/apiError';
import type { ApiResponse } from '@core/api/apiResponse';
import { requireApiData } from '@core/api/apiResponseData';
type ParameterValues = Record<string, string | number | boolean>;

/** Settings this page saves: each one is read by an operation in this system. */
export const parameterTextFields = ['postingProfile', 'prepaymentPostingProfile'] as const;
export const parameterBooleanFields = [
  'taxOnPrepayment',
  'priceDiscSearchPrice',
  'priceDiscSearchLineDisc',
  'priceDiscSearchMultilineDisc',
  'priceDiscSearchTotalDisc',
  'mandatoryTaxGroup',
  'autoSettle',
  'returnOrdersReasonReq',
  'postPackingSlip',
] as const;
/** Stored D365 fields the API refuses until their engine exists: shown with their value, never sent. */
export const parameterLockedBooleanFields = [
  'cancelPaymentReasonReq',
  'transReversalReasonReq',
  'creditNoteReasonReq',
] as const;
/**
 * D365 Accounts receivable parameters settings with no engine in this system: shown read-only
 * with the value the system behaves as, never sent to the server.
 */
export const CUSTOMER_PARAMETER_READ_ONLY_VALUES: ParameterValues = {
  invoiceTaxExemptNumberRequirement: 'none',
  oneTimeCustomerAccount: '',
  taxExemptNumberRequirement: 'none',
  defaultCustTransFilter: 'all',
  suppressPaymentScheduleDepreciation: false,
  assignEmployeeResponsible: false,
  preventCopyingRegistrationNumber: false,
  orderType: 'salesOrder',
  periodOfValidity: 0,
  salesOrderPool: '',
  salesOrigin: '',
  autoBatchReservation: false,
  invoiceTimeZone: 'legalEntity',
  freeTextInvoiceTimeZone: 'legalEntity',
  reservation: 'manual',
  salesOriginEnterprisePortal: '',
  salesDocumentTimeZone: 'user',
  packingSlipTimeZone: 'legalEntity',
  deferDirectDeliveryChains: false,
  markOrderAsVoided: false,
  promptQuantityOnPosting: false,
  onHoldSalesStatus: '',
  promptForItemList: false,
  promptForCustomerInformation: false,
  useBillingClassifications: false,
  maxSalesOrdersForPosting: 0,
  defaultNoteType: '',
  returnOrderValidityDays: 0,
  copyNotesToSalesOrder: false,
  quotationTypeCustomer: '',
  daysCampaignExpires: 0,
  daysBeforeFollowUp: 0,
};
export interface CustomerParametersRecord extends Record<string, unknown> {
  recId: number;
  key: number;
  dataAreaId: string;
  rowVersion: string | null;
  recVersion: number;
}
const endpoint = '/v1/CustParameters';
/** A missing PostPackingSlip (older API) behaves as Yes, like the server default. */
function isYes(value: unknown, missingMeansYes: boolean): boolean {
  if (value === undefined || value === null) return missingMeansYes;
  return value === 1 || value === 'Yes' || value === true;
}
export function parameterValues(record: CustomerParametersRecord): ParameterValues {
  return {
    ...Object.fromEntries(parameterTextFields.map((field) => [field, String(record[field] ?? '')])),
    ...Object.fromEntries(
      parameterBooleanFields.map((field) => [
        field,
        isYes(record[field], field === 'postPackingSlip'),
      ])
    ),
    ...Object.fromEntries(
      parameterLockedBooleanFields.map((field) => [field, isYes(record[field], false)])
    ),
    minRefund: Number(record.minRefund ?? 0),
  };
}
export const customerParametersApi = {
  async get(company: string, signal?: AbortSignal): Promise<CustomerParametersRecord | null> {
    const response = await apiClient.get<ApiResponse<CustomerParametersRecord[]>>(endpoint, {
      signal,
      headers: { 'X-Company': company },
    });
    const rows = requireApiData(response.data, 'customer parameters');
    if (!Array.isArray(rows)) throw new ApiError('Invalid customer parameters response.', 500);
    const matches = rows.filter(
      (row) => row.key === 0 && row.dataAreaId?.toLowerCase() === company.toLowerCase()
    );
    if (matches.length > 1)
      throw new ApiError('Multiple customer parameter records exist for this company.', 500);
    const record = matches[0] ?? null;
    if (record && (!Number.isSafeInteger(record.recId) || record.recId <= 0))
      throw new ApiError('Invalid customer parameters record.', 500);
    return record;
  },
  async save(
    record: CustomerParametersRecord,
    values: ParameterValues
  ): Promise<CustomerParametersRecord> {
    // Preserve fields not exposed by this form, including identity and concurrency metadata.
    const payload = { ...record };
    for (const field of parameterTextFields) payload[field] = String(values[field] ?? '');
    for (const field of parameterBooleanFields) payload[field] = values[field] ? 1 : 0;
    payload.minRefund = Number(values.minRefund ?? 0);
    const response = await apiClient.put<ApiResponse<CustomerParametersRecord>>(
      `${endpoint}/${record.recId}`,
      payload,
      { headers: { 'X-Company': record.dataAreaId } }
    );
    const saved = requireApiData(response.data, 'customer parameters');
    if (
      saved.recId !== record.recId ||
      saved.key !== record.key ||
      saved.dataAreaId?.toLowerCase() !== record.dataAreaId.toLowerCase()
    )
      throw new ApiError('Invalid customer parameters save response.', 500);
    return saved;
  },
};
