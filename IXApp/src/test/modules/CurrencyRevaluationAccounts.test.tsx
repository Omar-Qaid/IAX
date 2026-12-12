import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { CurrencyRevaluationAccountsPage } from '@modules/finance/general-ledger/ledger/pages/CurrencyRevaluationAccountsPage';

const state = vi.hoisted(() => ({ config: null as any, saved: [] as any[] }));
vi.mock('@patterns/list-details/ListDetailsPage', () => ({
  ListDetailsPage: (props: any) => {
    state.config = props.config;
    return null;
  },
}));
vi.mock('@core/company/useCompanyStore', () => ({ useCompanyStore: () => 'HBMC' }));
vi.mock('@core/localization/useAppTranslation', () => ({
  useAppTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: undefined }) }));
vi.mock('@modules/finance/foundation/currency/api/currencyApi', () => ({
  currencyApi: { list: async () => [{ recId: 5, currencyCode: 'AED', txt: 'Dirham' }] },
}));
vi.mock('@modules/finance/general-ledger/ledger/api/ledgerApi', () => ({
  ledgerApi: {
    current: async () => null,
    currencyGainLossAccounts: async () => [
      { accountType: 1, mainAccountId: '42000203', name: 'Realized', ledgerDimension: 9 },
    ],
    saveCurrencyGainLossAccounts: async (currency: string, rows: unknown[]) => {
      state.saved.push({ currency, rows });
      return [];
    },
  },
}));
afterEach(() => {
  cleanup();
  state.config = null;
  state.saved.length = 0;
});

it('lists currencies with their own gain and loss accounts and saves per currency', async () => {
  render(<CurrencyRevaluationAccountsPage />);
  const rows = await state.config.dataSource.load(new AbortController().signal);
  expect(rows[0]).toMatchObject({ id: 'AED', currencyCode: 'AED', name: 'Dirham' });
  expect(rows[0].gainLossAccounts[0].mainAccountId).toBe('42000203');
  await state.config.dataSource.update(rows[0]);
  expect(state.saved).toEqual([
    { currency: 'AED', rows: [{ accountType: 1, mainAccountId: '42000203' }] },
  ]);
  await expect(state.config.dataSource.create(rows[0])).rejects.toThrow();
});
