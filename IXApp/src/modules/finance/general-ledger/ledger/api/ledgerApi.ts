import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';
import { apiDataRequirer } from '@core/api/apiResponseData';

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
const requireLedger = apiDataRequirer({ resourceName: 'ledger' });

export const ledgerApi = {
  /** The selected company's ledger, or null when none is configured. */
  async current(signal?: AbortSignal): Promise<LedgerRecord | null> {
    const { data } = await apiClient.get<ApiResponse<LedgerRecord[]>>(endpoint, { signal });
    return requireLedger(data)[0] ?? null;
  },
  async update(record: LedgerRecord): Promise<LedgerRecord> {
    const { data } = await apiClient.put<ApiResponse<LedgerRecord>>(
      `${endpoint}/${record.recId}`,
      record
    );
    return requireLedger(data);
  },
  async gainLossAccounts(signal?: AbortSignal): Promise<LedgerGainLossAccountRecord[]> {
    const { data } = await apiClient.get<ApiResponse<LedgerGainLossAccountRecord[]>>(
      `${setup}/gain-loss-accounts`,
      { signal }
    );
    return requireLedger.array(data);
  },
  async saveGainLossAccounts(
    rows: Array<Pick<LedgerGainLossAccountRecord, 'accountType' | 'mainAccountId'>>
  ): Promise<LedgerGainLossAccountRecord[]> {
    const { data } = await apiClient.put<ApiResponse<LedgerGainLossAccountRecord[]>>(
      `${setup}/gain-loss-accounts`,
      rows
    );
    return requireLedger.array(data);
  },
  /** D365 Recalculate ledger periods: adds the missing ledger period status rows. */
  async recalculatePeriods(): Promise<{ createdPeriods: number; createdYears: number }> {
    const { data } = await apiClient.post<
      ApiResponse<{ createdPeriods: number; createdYears: number }>
    >(`${setup}/recalculate-periods`);
    return requireLedger(data);
  },
};
