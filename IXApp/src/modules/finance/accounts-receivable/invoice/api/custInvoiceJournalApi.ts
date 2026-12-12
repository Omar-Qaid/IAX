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
  dueDate?: string;
  qty?: number;
  volume?: number;
  weight?: number;
  orderAccount?: string;
  custGroup?: string;
  oneTimeCustomer?: number;
  languageId?: string;
  postingProfile?: string;
}

/** One open invoice of D365 Open customer invoices (CustTransOpen of a posted invoice). */
export interface CustOpenInvoiceRecord {
  openRecId: number;
  transRecId: number;
  invoice: string;
  voucher: string;
  accountNum: string;
  name: string;
  transDate: string;
  dueDate: string;
  currencyCode: string;
  invoiceAmount: number;
  payments: number;
  amountNotSettled: number;
  department: string;
  costCenter: string;
  worker: string;
  workerName: string;
  /** The posted invoice journal, for the Totals pane; null for invoices not posted from one. */
  journal: CustInvoiceJournalRecord | null;
}

export const custInvoiceJournalApi = {
  async load(signal?: AbortSignal): Promise<CustInvoiceJournalRecord[]> {
    const { data } = await apiClient.get<ApiResponse<CustInvoiceJournalRecord[]>>(
      '/v1/CustInvoiceJour',
      { signal }
    );
    return requireApiData(data, { message: 'Unable to load invoice journal.' });
  },
  async loadOpen(
    includeCreditNotes: boolean,
    signal?: AbortSignal
  ): Promise<CustOpenInvoiceRecord[]> {
    const { data } = await apiClient.get<ApiResponse<CustOpenInvoiceRecord[]>>(
      '/v1/CustInvoiceJour/open',
      { params: { includeCreditNotes }, signal }
    );
    return requireApiData(data, { message: 'Unable to load open customer invoices.' });
  },
};
