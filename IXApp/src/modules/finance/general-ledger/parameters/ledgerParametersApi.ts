import { apiClient } from '@core/api/apiClient';

/** D365 General ledger parameters (LedgerParameters). NoYes fields are 0 / 1. */
export interface LedgerParameters {
  abortErrorAccount: number;
  checkContinuous: number;
  checkVoucher: number;
  checkJournalizing: number;
  allowMultipleTransactionsWithinOneVoucher: number;
  reverseOppositeSignAmounts: number;
  transactionReversalCorrection: number;
  maxRoundingDifferenceMst: number;
  limitedOpenFiscalPeriods: number;
  periodClosingPosting: number;
  deleteOpening: number;
  openingVoucher: number;
  yearClosed: number;
  enableLedgerSettlement: number;
  enableLedgerSettlementPartialSettlement: number;
}
const endpoint = '/v1/LedgerParameters';
export const ledgerParametersApi = {
  async get(signal?: AbortSignal): Promise<LedgerParameters> {
    return (await apiClient.get<LedgerParameters>(endpoint, { signal })).data;
  },
  async save(input: LedgerParameters): Promise<LedgerParameters> {
    return (await apiClient.put<LedgerParameters>(endpoint, input)).data;
  },
};
