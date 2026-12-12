import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import {
  paymentTermSections,
  paymentTermSource,
  paymentTermValues,
} from '@modules/finance/foundation/payment-setup/components/paymentTermSections';

describe('payment term reference fields', () => {
  it('enables the cutoff day only for cutoff-date terms and links shared setup records', () => {
    const t = ((key: string) => key) as TFunction;
    const fields = (method: number) =>
      paymentTermSections(t, method).flatMap(
        (section) => section.groups?.flatMap((group) => group.fields) ?? []
      );
    for (const method of [0, 1, 2]) {
      expect(fields(method).find((field) => field.name === 'cutOffDay')?.disabled).toBe(true);
    }
    expect(fields(3).find((field) => field.name === 'cutOffDay')?.disabled).toBe(false);
    expect(fields(0).find((field) => field.name === 'paymMethod')?.masterRoute).toBeUndefined();
    expect(fields(0).find((field) => field.name === 'paymDayId')?.masterRoute).toBe(
      '/foundation/payment-days'
    );
    expect(fields(0).find((field) => field.name === 'paymSched')?.masterRoute).toBe(
      '/foundation/payment-schedules'
    );
  });
  it('round trips enum and NoYes values without dropping concurrency or unexposed fields', () => {
    const source = {
      recId: 42,
      rowVersion: 'AQ==',
      cash: 1,
      paymMethod: 3,
      cutOffDay: 25,
      creditCardPaymentType: 2,
      shipCarrierCertifiedCheck: 0,
      creditCardCreditCheck: 1,
      paymSched: 'MONTHLY',
      paymDayId: 'FRIDAY',
      additionalMonths: 2,
      cashLedgerDimension: 123,
    };
    const values = paymentTermValues(source);
    expect(values.cash).toBe(true);
    expect(values.shipCarrierCertifiedCheck).toBe(false);
    expect(values.paymMethod).toBe('3');
    expect(paymentTermSource(source, values)).toEqual(source);
    expect(paymentTermSource(source, { ...values, cash: false, paymMethod: '1' })).toEqual({
      ...source,
      cash: 0,
      paymMethod: 1,
    });
  });

  it('initializes a new term with valid enum and boolean defaults', () => {
    const result = paymentTermSource({}, paymentTermValues({}));
    expect(result).toMatchObject({
      cash: 0,
      paymMethod: 0,
      cutOffDay: 0,
      creditCardPaymentType: 0,
      paymSched: '',
      paymDayId: '',
    });
  });
});
