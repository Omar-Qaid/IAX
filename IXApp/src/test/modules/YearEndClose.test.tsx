import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { YearEndClosePage } from '@modules/finance/general-ledger/year-end-close/pages/YearEndClosePage';

const state = vi.hoisted(() => ({ config: null as any, posted: [] as any[] }));
vi.mock('@patterns/list-details/ListDetailsPage', () => ({
  ListDetailsPage: (props: any) => {
    state.config = props.config;
    return null;
  },
}));
vi.mock('@shared/components/dialogs/AppActionDrawer', () => ({ AppActionDrawer: () => null }));
vi.mock('@shared/hooks/useNotifications', () => ({
  useNotifications: () => ({ notifyError: vi.fn(), notifySuccess: vi.fn() }),
}));
vi.mock('@core/company/useCompanyStore', () => ({ useCompanyStore: () => 'HBMC' }));
vi.mock('@core/localization/useAppTranslation', () => ({
  useAppTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ data: undefined }),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock('@modules/finance/general-ledger/ledger/api/ledgerApi', () => ({
  ledgerApi: { current: async () => ({ recId: 3, fiscalCalendar: 1 }) },
}));
vi.mock('@modules/finance/general-ledger/year-end-close/api/yearEndCloseApi', () => ({
  yearEndCloseApi: {
    history: async () => [
      {
        recId: 9,
        processDateTime: '2026-01-22T14:11:58',
        ledgerName: 'HBMC',
        fiscalYear: '2024',
        voucher: 'YEAR-OPEN-1-1',
      },
    ],
  },
}));
afterEach(() => {
  cleanup();
  state.config = null;
});

it('shows the company ledger as the year-end close group with its close history', async () => {
  render(<YearEndClosePage />);
  expect(state.config.readOnly).toBe(true);
  expect(state.config.singleRecord).toBe(true);
  const [group] = await state.config.dataSource.load(new AbortController().signal);
  expect(group).toMatchObject({ groupName: 'HBMC', fiscalCalendar: 1 });
  expect(group.history[0].voucher).toBe('YEAR-OPEN-1-1');
  const commands = state.config.commands.map((command: any) => [command.id, !!command.disabled]);
  expect(commands).toEqual([
    ['template', true],
    ['validate', true],
    ['run', false],
  ]);
});
