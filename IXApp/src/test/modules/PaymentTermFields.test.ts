import { describe, expect, it } from 'vitest';
import {
  paymentTermSource,
  paymentTermValues,
} from '@modules/finance/accounts-receivable/setup/components/paymentTermSections';

describe('payment term reference fields', () => {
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
