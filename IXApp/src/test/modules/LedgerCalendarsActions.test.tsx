import React from 'react';
import { act, cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { LedgerCalendarsPage } from '@modules/finance/general-ledger/fiscal-calendar/pages/LedgerCalendarsPage';

const state = vi.hoisted(() => ({
  config: null as any,
  permitted: true,
  status: 0,
  save: vi.fn(),
  refetch: vi.fn(),
  notify: vi.fn(),
}));
vi.mock('@patterns/list-details/ListDetailsPage', () => ({
  ListDetailsPage: ({ config }: any) => {
    state.config = config;
    return null;
  },
}));
vi.mock('@shared/components/data-grid/DataGrid', () => ({ DataGrid: () => null }));
vi.mock('@core/company/useCompanyStore', () => ({ useCompanyStore: () => 'USMF' }));
vi.mock('@core/auth/useAuth', () => ({
  useAuth: () => ({ hasPermission: () => state.permitted }),
}));
vi.mock('@core/localization/useAppTranslation', () => ({
  useAppTranslation: () => ({ t: (_: string, fallback: string) => fallback }),
}));
vi.mock('@shared/hooks/useNotifications', () => ({
  useNotifications: () => ({ notifyError: state.notify }),
}));
vi.mock('@tanstack/react-query', () => ({
  useQuery: ({ queryKey }: any) => ({
    data:
      queryKey[1] === 'ledger'
        ? { recId: 1, fiscalCalendar: 1 }
        : queryKey[1] === 'ledger-periods'
          ? [{ recId: 11, ledger: 1, fiscalCalendarPeriod: 2, status: state.status }]
          : [],
    refetch: state.refetch,
  }),
}));
vi.mock('@modules/finance/general-ledger/fiscal-calendar/components/fiscalCalendarShared', () => ({
  FiscalCalendarSelect: () => null,
  FiscalYearSelect: () => null,
  PERIOD_STATUS_LABELS: ['Open', 'On hold', 'Permanently closed', 'Year closed'],
  PERIOD_TYPE_LABELS: ['Operating'],
  comparePeriods: () => 0,
  useFiscalCalendarData: () => ({ calendars: [], years: [], periods: [] }),
}));
vi.mock('@modules/finance/general-ledger/fiscal-calendar/api/fiscalCalendarApi', () => ({
  fiscalCalendarApi: { setPeriodStatus: state.save },
  MODULE_ACCESS_FIELDS: [],
}));
const period = {
  id: '2',
  recId: 2,
  fiscalCalendar: 1,
  fiscalCalendarYear: 1,
  name: 'January',
  shortName: 'Jan',
  type: 0,
  startDate: '2026-01-01',
  endDate: '2026-01-31',
  month: 1,
  quarter: 1,
};
const hold = () => state.config.sections({ record: period })[0].commands[0].items[1];
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  state.permitted = true;
  state.status = 0;
});

it('uses the newly selected period and suppresses duplicate status requests', async () => {
  let finish!: () => void;
  state.save.mockImplementation(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      })
  );
  render(<LedgerCalendarsPage />);
  act(() => state.config.onSelectionChange(period));
  const command = hold();
  act(() => {
    command.onClick();
    command.onClick();
  });
  expect(state.save).toHaveBeenCalledExactlyOnceWith(11, 1);
  expect(state.config.interactionLocked).toBe(true);
  await act(async () => finish());
  expect(state.refetch).toHaveBeenCalled();
  expect(state.config.interactionLocked).toBe(false);
});

it('reports a rejected status update and unlocks the page', async () => {
  state.save.mockRejectedValue(new Error('Period cannot be changed'));
  render(<LedgerCalendarsPage />);
  act(() => state.config.onSelectionChange(period));
  act(() => hold().onClick());
  await waitFor(() => expect(state.notify).toHaveBeenCalledWith('Period cannot be changed'));
  await waitFor(() => expect(state.config.interactionLocked).toBe(false));
});

it.each([
  ['permission', false, 0],
  ['closed period', true, 2],
] as const)(
  'guards status changes for %s even when a callback is invoked directly',
  (_, permission, status) => {
    state.permitted = permission;
    state.status = status;
    render(<LedgerCalendarsPage />);
    act(() => state.config.onSelectionChange(period));
    expect(hold().disabled).toBe(true);
    act(() => hold().onClick());
    expect(state.save).not.toHaveBeenCalled();
  }
);
