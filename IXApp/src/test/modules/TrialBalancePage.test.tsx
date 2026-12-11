import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TrialBalancePage } from '@modules/finance/general-ledger/trial-balance/pages/TrialBalancePage';

const state = vi.hoisted(() => ({ props: null as any, refetch: vi.fn(), query: null as any }));
vi.mock('@core/company/useCompanyStore', () => ({ useCompanyStore: () => 'USMF' }));
vi.mock('@core/localization/useAppTranslation', () => ({
  useAppTranslation: () => ({ t: (_: string, fallback: string) => fallback }),
}));
vi.mock('@tanstack/react-query', () => ({
  useQuery: (query: unknown) => {
    state.query = query;
    return {
      refetch: state.refetch,
      isFetching: false,
      data: {
        lines: [
          {
            mainAccountId: '110100',
            name: 'Cash',
            openingDebit: 1000,
            openingCredit: 0,
            debit: 20,
            credit: 5,
            debitBalance: 1015,
            creditBalance: 0,
          },
        ],
      },
    };
  },
}));
vi.mock('@patterns/simple-list/SimpleListPage', () => ({
  SimpleListPage: (props: any) => {
    state.props = props;
    return props.filterBar;
  },
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const show = () =>
  render(
    <MemoryRouter>
      <TrialBalancePage />
    </MemoryRouter>
  );

it('does not refresh without calculated parameters; refreshes after Calculate', () => {
  show();
  expect(state.query.enabled).toBe(false);
  state.props.dataSource.refresh();
  expect(state.refetch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Calculate balances' }));
  expect(state.query.enabled).toBe(true);
  state.props.dataSource.refresh();
  expect(state.refetch).toHaveBeenCalledTimes(1);
});

it('rejects reversed or empty date ranges', () => {
  show();
  fireEvent.change(screen.getByLabelText('From date'), { target: { value: '2026-12-31' } });
  fireEvent.change(screen.getByLabelText('To date'), { target: { value: '2026-01-01' } });
  expect(screen.getByRole('button', { name: 'Calculate balances' })).toBeDisabled();
  fireEvent.change(screen.getByLabelText('To date'), { target: { value: '' } });
  expect(screen.getByRole('button', { name: 'Calculate balances' })).toBeDisabled();
  expect(state.query.enabled).toBe(false);
});

it('preserves raw numeric values for sorting and formats only the visible cell', () => {
  show();
  const row = state.props.dataSource.rows[0];
  expect(row.opening).toBe(1000);
  expect(row.closing).toBe(1015);
  for (const field of ['opening', 'debit', 'credit', 'closing']) {
    const column = state.props.columns.find((item: any) => item.field === field);
    expect(column.type).toBe('number');
    expect(column.valueGetter).toBeUndefined();
    expect(typeof column.renderCell({ row })).toBe('string');
  }
});
