import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ForeignCurrencyRevaluationPage } from '@modules/finance/general-ledger/currency-revaluation/pages/ForeignCurrencyRevaluationPage';

const state = vi.hoisted(() => ({ props: null as any }));
vi.mock('@patterns/simple-list/SimpleListPage', () => ({
  SimpleListPage: (props: any) => {
    state.props = props;
    return null;
  },
}));
vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
vi.mock('@core/auth/useAuth', () => ({ useAuth: () => ({ hasPermission: () => true }) }));
vi.mock('@core/company/useCompanyStore', () => ({ useCompanyStore: () => 'HBMC' }));
vi.mock('@core/localization/useAppTranslation', () => ({
  useAppTranslation: () => ({ t: (key: string, fallback?: string) => fallback ?? key, isRtl: false }),
}));
vi.mock('@shared/hooks/useNotifications', () => ({
  useNotifications: () => ({ notifyError: vi.fn(), notifySuccess: vi.fn() }),
}));
vi.mock('@tanstack/react-query', () => ({
  useQuery: ({ queryKey }: { queryKey: unknown[] }) => ({
    data:
      queryKey[1] === 'currencies'
        ? []
        : [
            {
              recId: 4,
              processDateTime: '2026-12-12T06:00:00',
              legalEntity: 'HBMC',
              fromDate: '2026-12-01',
              toDate: '2026-12-12',
              dateOfRate: '2026-12-12',
              mainAccounts: 1,
              currencies: '',
              voucher: 'V-1',
              reversed: false,
              reversalVoucher: '',
              reviewed: true,
              notes: '',
            },
          ],
    refetch: vi.fn(),
  }),
}));
afterEach(() => {
  cleanup();
  state.props = null;
});

it('lists revaluation runs with the D365 history columns', () => {
  render(<ForeignCurrencyRevaluationPage />);
  expect(state.props.columns.map((column: any) => column.field)).toEqual([
    'processDateTime',
    'legalEntity',
    'fromDate',
    'toDate',
    'dateOfRate',
    'mainAccounts',
    'currencies',
    'voucher',
    'reversed',
    'reviewed',
    'notes',
  ]);
  const row = state.props.dataSource.rows[0];
  const value = (field: string) =>
    state.props.columns.find((column: any) => column.field === field).valueGetter({ row });
  expect([value('mainAccounts'), value('currencies'), value('reviewed')]).toEqual([
    'balanceSheet',
    'All',
    'Yes',
  ]);
});
