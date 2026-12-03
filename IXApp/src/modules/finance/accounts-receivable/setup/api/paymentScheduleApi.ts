import { createEntityApi } from '@core/api/createEntityApi';

export interface PaymentScheduleDto extends Record<string, unknown> {
  recId: number;
  name: string;
  description: string;
  numOfPayment: number;
  amountCur: number;
  lowestAmount: number;
  payBy: number;
  periodUnit: number;
  qtyUnit: number;
  taxDistribution: number;
  mcrMiscChargeDist: number;
  mcrMinOrderValue: number;
  mcrMaxOrderValue: number;
  mcrMinNumInstallments: number;
  mcrMaxNumInstallments: number;
  mcrFlexiblePlan: number;
}
export type PaymentSchedule = PaymentScheduleDto & { id: string };
export interface PaymentScheduleLineDto extends Record<string, unknown> {
  recId: number;
  name: string;
  lineNum: number;
  percentAmount: number;
  value: number;
  qty: number;
  cfmPrepayment: number;
  mcrShipping: number;
}
export type PaymentScheduleLine = PaymentScheduleLineDto & { id: string };

export const paymentScheduleApi = createEntityApi<PaymentScheduleDto, PaymentSchedule>({
  endpoint: '/v1/PaymSched',
  resourceName: 'payment schedules',
  toRecord: (dto) => ({ ...dto, id: String(dto.recId) }),
  toDto: ({ id, ...dto }) => {
    void id;
    return dto;
  },
});
export const paymentScheduleLineApi = createEntityApi<PaymentScheduleLineDto, PaymentScheduleLine>({
  endpoint: '/v1/PaymSchedLine',
  resourceName: 'payment schedule lines',
  toRecord: (dto) => ({ ...dto, id: String(dto.recId) }),
  toDto: ({ id, ...dto }) => {
    void id;
    return dto;
  },
});
