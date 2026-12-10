import type { BalancePartyKind, PartyOpenBalanceCurrency } from './types';

export interface BalanceRow {
  id: string;
  description: string;
  currency: string;
  amountCur?: number | null;
  amountMst?: number | null;
  amountReporting?: number | null;
}

/** Build balance rows without imposing a view's choice of visible currencies. */
export function buildBalanceRows(
  balance: PartyOpenBalanceCurrency,
  kind: BalancePartyKind,
  translate: (key: string) => string,
  currencies = balance.currencies
): BalanceRow[] {
  const rows: BalanceRow[] = currencies.map((currency) => ({
    id: `currency-${currency.currencyCode}`,
    description: translate('balanceInCurrency'),
    currency: currency.currencyCode,
    amountCur: currency.amountCur,
    amountMst: currency.amountMst,
    amountReporting: balance.reportingCurrency ? currency.amountReporting : undefined,
  }));
  rows.push(
    {
      id: 'accounting',
      description: translate('accountingBalance'),
      currency: '',
      amountMst: balance.balanceMst,
    },
    {
      id: 'reporting',
      description: translate('reportingBalance'),
      currency: '',
      amountReporting: balance.reportingCurrency ? balance.balanceReporting : undefined,
    }
  );
  if (kind === 'customer') {
    rows.push(
      {
        id: 'credit',
        description: translate('creditLimit'),
        currency: '',
        amountMst: balance.creditMax,
      },
      {
        id: 'remaining',
        description: translate('creditRemaining'),
        currency: '',
        amountMst: balance.creditMax - balance.balanceMst,
      }
    );
  }
  return rows;
}
