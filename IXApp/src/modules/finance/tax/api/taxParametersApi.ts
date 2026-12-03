import { apiClient } from '@core/api/apiClient';

/** D365 TaxParameters (basic fields). Enum values as in the AOT. */
export interface TaxParameters {
  checkIntersection: number;
  journalInclTax: number;
  /** TaxCalculationDateType: 0 InvoiceDate, 1 DeliveryDate, 2 DocumentDate. */
  taxCalculationDateType: number;
  /** TaxCalcPrin: 0 Total, 1 Line. */
  calculatePrinciple: number;
  conditionalTax: number;
  taxLessCashDisc: number;
  reverseOnCashDisc: number;
  cashDiscOnInvoice: number;
  delayTaxCalculation: number;
  taxOnOverpayment: number;
  mandatoryTaxDirection: number;
  /** TaxObligationCompany: 0 Destination, 1 Source. */
  taxObligationCompany: number;
  /** TaxCurConvPath: 0 AccountingCurrency, 1 ReportingCurrency. */
  taxCurConvPath: number;
}
const endpoint = '/v1/TaxParameters';
export const taxParametersApi = {
  async get(signal?: AbortSignal): Promise<TaxParameters> {
    return (await apiClient.get<TaxParameters>(endpoint, { signal })).data;
  },
  async save(input: TaxParameters): Promise<TaxParameters> {
    return (await apiClient.put<TaxParameters>(endpoint, input)).data;
  },
};
