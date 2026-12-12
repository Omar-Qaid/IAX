import { requireApiData } from '@core/api/apiResponseData';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';

export interface CustInvoiceJournalRecord {
  recId: number;
  invoiceId: string;
  invoiceAccount: string;
  invoicingName: string;
  salesId: string;
  workerId: string;
  workerName: string;
  projId: string;
  invoiceDate: string;
  ledgerVoucher: string;
  currencyCode: string;
  invoiceAmount: number;
  salesTaxAmount: number;
  intercompanyCompanyId: string;
  intercompanyPosted: number;
  eInvoiceLineSpecific: number;
  // Totals drawer fields (stored on CustInvoiceJour).
  exchRate?: number;
  sumLineDisc?: number;
  salesBalance?: number;
  endDisc?: number;
  sumMarkup?: number;
  cashDisc?: number;
  cashDiscDate?: string;
  qty?: number;
  volume?: number;
  weight?: number;
  orderAccount?: string;
  custGroup?: string;
  oneTimeCustomer?: number;
  languageId?: string;
  postingProfile?: string;
}

export const custInvoiceJournalApi = {
  async load(signal?: AbortSignal): Promise<CustInvoiceJournalRecord[]> {
    const { data } = await apiClient.get<ApiResponse<CustInvoiceJournalRecord[]>>(
      '/v1/CustInvoiceJour',
      { signal }
    );
    return requireApiData(data, { message: 'Unable to load invoice journal.' });
  },
};
