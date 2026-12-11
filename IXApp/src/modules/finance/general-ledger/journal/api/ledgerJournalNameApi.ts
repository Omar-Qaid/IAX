import { ApiError } from '@core/api/apiError';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';

/** D365 LedgerJournalName: one journal-name setup record, as LedgerJournalNameDto carries it. */
export interface LedgerJournalNameRecord {
  id: string;
  recId: number;
  journalName: string;
  name: string;
  journalType: number;
  numberSequenceTable: number;
  newVoucher: number;
  voucherAllocatedAtPosting: number;
  detailSummary: number;
  defaultDimension: number;
  offsetLedgerDimension: number;
  offsetAccountType: number;
  fixedOffsetAccount: number;
  currencyCode: string;
  fixedExchRate: number;
  workflowApproval: number;
  ledgerJournalInclTax: number;
  isAdvancedPayment: number;
  ledgerJournalFeePosting: number;
  approveActive: number;
  approveGroupId: string;
  taxHideAmountFields: number;
}

type LedgerJournalNameDto = Omit<LedgerJournalNameRecord, 'id'>;

const endpoint = '/v1/LedgerJournalName';

const requireData = <T>(response: ApiResponse<T>): T => {
  if (!response.success || response.data == null)
    throw new ApiError(response.message || 'The journal name response did not contain data.', 500);
  return response.data;
};

const toRecord = (dto: LedgerJournalNameDto): LedgerJournalNameRecord => ({
  ...dto,
  id: String(dto.recId),
  journalName: dto.journalName ?? '',
  name: dto.name ?? '',
  currencyCode: dto.currencyCode ?? '',
  approveGroupId: dto.approveGroupId ?? '',
});

const payload = (x: LedgerJournalNameRecord): LedgerJournalNameDto => ({
  recId: x.recId,
  journalName: x.journalName.trim(),
  name: x.name.trim(),
  journalType: x.journalType,
  numberSequenceTable: x.numberSequenceTable,
  newVoucher: x.newVoucher,
  voucherAllocatedAtPosting: x.voucherAllocatedAtPosting,
  detailSummary: x.detailSummary,
  defaultDimension: x.defaultDimension,
  offsetLedgerDimension: x.offsetLedgerDimension,
  offsetAccountType: x.offsetAccountType,
  fixedOffsetAccount: x.fixedOffsetAccount,
  currencyCode: x.currencyCode.trim().toUpperCase(),
  fixedExchRate: x.fixedExchRate,
  workflowApproval: x.workflowApproval,
  ledgerJournalInclTax: x.ledgerJournalInclTax,
  isAdvancedPayment: x.isAdvancedPayment ?? 0,
  ledgerJournalFeePosting: x.ledgerJournalFeePosting ?? 0,
  approveActive: x.approveActive ?? 0,
  approveGroupId: (x.approveGroupId ?? '').trim(),
  taxHideAmountFields: x.taxHideAmountFields ?? 0,
});

export const ledgerJournalNameApi = {
  /** Read-only voucher-series lookup; journal setup does not own sequence maintenance. */
  async numberSequences(
    signal?: AbortSignal
  ): Promise<{ recId: number; numberSequence: string }[]> {
    return requireData(
      (
        await apiClient.get<ApiResponse<{ recId: number; numberSequence: string }[]>>(
          '/v1/SysNumberSequence',
          { signal }
        )
      ).data
    );
  },
  async list(signal?: AbortSignal): Promise<LedgerJournalNameRecord[]> {
    return requireData(
      (await apiClient.get<ApiResponse<LedgerJournalNameDto[]>>(endpoint, { signal })).data
    ).map(toRecord);
  },
  async create(x: LedgerJournalNameRecord): Promise<LedgerJournalNameRecord> {
    return toRecord(
      requireData(
        (
          await apiClient.post<ApiResponse<LedgerJournalNameDto>>(endpoint, {
            ...payload(x),
            recId: 0,
          })
        ).data
      )
    );
  },
  async update(x: LedgerJournalNameRecord): Promise<LedgerJournalNameRecord> {
    return toRecord(
      requireData(
        (
          await apiClient.put<ApiResponse<LedgerJournalNameDto>>(
            `${endpoint}/${x.recId}`,
            payload(x)
          )
        ).data
      )
    );
  },
  async delete(x: LedgerJournalNameRecord): Promise<void> {
    if (
      requireData((await apiClient.delete<ApiResponse<boolean>>(`${endpoint}/${x.recId}`)).data) !==
      true
    )
      throw new ApiError('The journal name could not be deleted.', 400);
  },
};
