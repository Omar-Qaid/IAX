import { createEntityApi } from '@core/api/createEntityApi';

interface CashDiscountDto extends Record<string, unknown> {
  recId: number;
  cashDiscCode: string;
  description: string;
  numOfMonths: number;
  numOfDays: number;
  discPct: number;
  cashDiscLedgerDimension: number;
}
export interface CashDiscountRecord extends CashDiscountDto {
  id: string;
  source: Record<string, unknown>;
}

export const cashDiscountApi = createEntityApi<CashDiscountDto, CashDiscountRecord>({
  endpoint: '/v1/CashDisc',
  resourceName: 'cash discounts',
  toRecord: (dto) => ({ ...dto, id: String(dto.recId), source: dto }),
  toDto: (record) => ({
    ...record.source,
    recId: record.recId,
    cashDiscCode: record.cashDiscCode.trim(),
    description: record.description,
    numOfMonths: record.numOfMonths,
    numOfDays: record.numOfDays,
    discPct: record.discPct,
    cashDiscLedgerDimension: record.cashDiscLedgerDimension,
  }),
});
