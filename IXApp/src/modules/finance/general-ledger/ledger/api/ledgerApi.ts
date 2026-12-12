import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';
import { requireApiData } from '@core/api/apiResponseData';

/** D365 Ledger: the legal entity's ledger (chart of accounts, fiscal calendar, currencies). */
export interface LedgerRecord {
  recId: number;
  name: string;
  description: string;
  chartOfAccounts: number;
  fiscalCalendar: number;
  primaryForLegalEntity: number;
  accountingCurrency: string;
  reportingCurrency: string;
  defaultExchangeRateType: number;
  reportingCurrencyExchangeRateType: number;
}

/** CurrencyGainLossAccountType: 1 Realized gain, 2 Realized loss, 3 Unrealized gain, 4 Unrealized loss. */
export type GainLossAccountType = 1 | 2 | 3 | 4;

/** One row of the ledger's "Accounts for currency revaluation" grid (LedgerGainLossAccount). */
export interface LedgerGainLossAccountRecord {
  accountType: GainLossAccountType;
  mainAccountId: string;
  name: string;
  ledgerDimension: number;
}

const endpoint = '/v1/Ledger';
const setup = '/v1/LedgerSetup';

export const ledgerApi = {
  /** The selected company's ledger, or null when none is configured. */
  async current(signal?: AbortSignal): Promise<LedgerRecord | null> {
    const { data } = await apiClient.get<ApiResponse<LedgerRecord[]>>(endpoint, { signal });
    return requireApiData(data, 'ledger')[0] ?? null;
  },
  async update(record: LedgerRecord): Promise<LedgerRecord> {
    const { data } = await apiClient.put<ApiResponse<LedgerRecord>>(
      `${endpoint}/${record.recId}`,
      record
    );
    return requireApiData(data, 'ledger');
  },
  async gainLossAccounts(signal?: AbortSignal): Promise<LedgerGainLossAccountRecord[]> {
    return (
      await apiClient.get<LedgerGainLossAccountRecord[]>(`${setup}/gain-loss-accounts`, { signal })
    ).data;
  },
  async saveGainLossAccounts(
    rows: Array<Pick<LedgerGainLossAccountRecord, 'accountType' | 'mainAccountId'>>
  ): Promise<LedgerGainLossAccountRecord[]> {
    return (await apiClient.put<LedgerGainLossAccountRecord[]>(`${setup}/gain-loss-accounts`, rows))
      .data;
  },
  /** D365 Currency revaluation accounts: one currency's gain and loss accounts (empty rows fall back to the ledger's). */
  async currencyGainLossAccounts(
    currencyCode: string,
    signal?: AbortSignal
  ): Promise<LedgerGainLossAccountRecord[]> {
    return (
      await apiClient.get<LedgerGainLossAccountRecord[]>(
        `${setup}/currency-gain-loss-accounts/${encodeURIComponent(currencyCode)}`,
        { signal }
      )
    ).data;
  },
  async saveCurrencyGainLossAccounts(
    currencyCode: string,
    rows: Array<Pick<LedgerGainLossAccountRecord, 'accountType' | 'mainAccountId'>>
  ): Promise<LedgerGainLossAccountRecord[]> {
    return (
      await apiClient.put<LedgerGainLossAccountRecord[]>(
        `${setup}/currency-gain-loss-accounts/${encodeURIComponent(currencyCode)}`,
        rows
      )
    ).data;
  },
  /** D365 Recalculate ledger periods: adds the missing ledger period status rows. */
  async recalculatePeriods(): Promise<{ createdPeriods: number; createdYears: number }> {
    return (await apiClient.post(`${setup}/recalculate-periods`)).data;
  },
};
