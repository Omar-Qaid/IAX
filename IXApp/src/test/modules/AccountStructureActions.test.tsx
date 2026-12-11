import React from 'react';
import { act, cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AccountStructureDetails } from '@modules/finance/general-ledger/dimensions/pages/AccountStructuresPage';

const state = vi.hoisted(() => ({
  config: null as any,
  activate: vi.fn(),
  notify: vi.fn(),
  invalidate: vi.fn(),
  permitted: true,
}));
vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
  useSearchParams: () => [new URLSearchParams()],
}));
vi.mock('@patterns/list-details/ListDetailsPage', () => ({
  ListDetailsPage: ({ config }: any) => {
    state.config = config;
    return null;
  },
}));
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
  useQuery: () => ({ data: [] }),
  useQueryClient: () => ({ invalidateQueries: state.invalidate }),
}));
vi.mock('@modules/finance/general-ledger/dimensions/api/accountStructureApi', () => ({
  accountStructureApi: { activate: state.activate },
}));
const row = {
  id: '1',
  recId: 1,
  name: 'BS',
  description: 'Balance sheet',
  isDraft: true,
  isAssignedToLedger: false,
  segments: [],
};
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  state.permitted = true;
});

it('reports activation errors and unlocks the form for retry', async () => {
  state.activate.mockRejectedValue(new Error('Invalid segment range'));
  render(<AccountStructureDetails />);
  act(() => state.config.commands(row)[0].onClick(row));
  await waitFor(() => expect(state.notify).toHaveBeenCalledWith('Invalid segment range'));
  await waitFor(() => expect(state.config.interactionLocked).toBe(false));
  expect(state.invalidate).not.toHaveBeenCalled();
});

it('suppresses duplicate activation and refreshes after success', async () => {
  let finish!: () => void;
  state.activate.mockImplementation(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      })
  );
  render(<AccountStructureDetails />);
  const command = state.config.commands(row)[0];
  act(() => {
    command.onClick(row);
    command.onClick(row);
  });
  expect(state.activate).toHaveBeenCalledTimes(1);
  expect(state.config.commands(row)[0].disabled).toBe(true);
  await act(async () => finish());
  expect(state.invalidate).toHaveBeenCalled();
});

it('disables activation without permission and keeps saved structures non-editable', () => {
  state.permitted = false;
  render(<AccountStructureDetails />);
  expect(state.config.commands(row)[0].disabled).toBe(true);
  expect(state.config.canEditRecord(row)).toBe(false);
});
