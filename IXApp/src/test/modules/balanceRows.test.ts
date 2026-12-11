import { describe, expect, it } from 'vitest';
import { buildBalanceRows } from '@modules/Shared/types/party-balance/balanceRows';
import type { PartyOpenBalanceCurrency } from '@modules/Shared/types/party-balance/types';

const balance: PartyOpenBalanceCurrency = {
  recId: 1,
  accountNum: 'C1',
  name: 'Name',
  nameAlias: '',
  currencyCode: 'SAR',
  accountingCurrency: 'SAR',
  reportingCurrency: '',
  balanceMst: 25,
  balanceReporting: null,
  creditMax: 100,
  reconciled: true,
  relatedAccounts: [],
  currencies: [
    { currencyCode: 'SAR', amountCur: 25, amountMst: 25, amountReporting: null },
    { currencyCode: 'USD', amountCur: 0, amountMst: 0, amountReporting: null },
  ],
};

describe('balance rows', () => {
  it('retains vendor currency rows and omits customer credit rows', () => {
    const rows = buildBalanceRows(balance, 'vendor', (key) => key);
    expect(rows.map((row) => row.id)).toEqual([
      'currency-SAR',
      'currency-USD',
      'accounting',
      'reporting',
    ]);
    expect(rows[0].amountReporting).toBeUndefined();
  });

  it('accepts customer-filtered currencies and calculates remaining credit', () => {
    const rows = buildBalanceRows(
      balance,
      'customer',
      (key) => key,
      balance.currencies.slice(0, 1)
    );
    expect(rows.map((row) => row.id)).toEqual([
      'currency-SAR',
      'accounting',
      'reporting',
      'credit',
      'remaining',
    ]);
    expect(rows.find((row) => row.id === 'remaining')?.amountMst).toBe(75);
  });
});
