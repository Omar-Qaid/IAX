import { createEntityApi } from '@core/api/createEntityApi';

/** D365 PaymDay. */
export interface PaymentDayDto extends Record<string, unknown> {
  recId: number;
  paymDayId: string;
  description: string;
}
export type PaymentDay = PaymentDayDto & { id: string };

/** D365 PaymDayLine: weekMonth 0 = Week (dayOfWeek 1-7, Monday first), 1 = Month (dayOfMonth 1-31). */
export interface PaymentDayLineDto extends Record<string, unknown> {
  recId: number;
  paymDayId: string;
  weekMonth: number;
  dayOfWeek: number;
  dayOfMonth: number;
}
export type PaymentDayLine = PaymentDayLineDto & { id: string };

const toDto = <T extends { id: string }>({ id, ...dto }: T) => {
  void id;
  return dto;
};

export const paymentDayApi = createEntityApi<PaymentDayDto, PaymentDay>({
  endpoint: '/v1/PaymDay',
  resourceName: 'payment days',
  toRecord: (dto) => ({ ...dto, id: String(dto.recId) }),
  toDto: (record) => ({
    ...toDto(record),
    recId: record.recId,
    paymDayId: record.paymDayId,
    description: record.description,
  }),
});
export const paymentDayLineApi = createEntityApi<PaymentDayLineDto, PaymentDayLine>({
  endpoint: '/v1/PaymDayLine',
  resourceName: 'payment day lines',
  toRecord: (dto) => ({ ...dto, id: String(dto.recId) }),
  toDto: (record) => ({
    ...toDto(record),
    recId: record.recId,
    paymDayId: record.paymDayId,
    weekMonth: record.weekMonth,
    dayOfWeek: record.dayOfWeek,
    dayOfMonth: record.dayOfMonth,
  }),
});
