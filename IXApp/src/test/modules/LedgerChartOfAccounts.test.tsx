import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { apiClient } from '@core/api/apiClient';
import { useCompanyStore } from '@core/company/useCompanyStore';
import type { EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { LedgerChartOfAccountsPage } from '@modules/finance/general-ledger/chart-of-accounts/pages/LedgerChartOfAccountsPage';
import {
  ledgerChartOfAccountsApi,
  matchesMainAccountMask,
  type LedgerChartOfAccountsRecord,
} from '@modules/finance/general-ledger/chart-of-accounts/api/ledgerChartOfAccountsApi';
import { GENERAL_LEDGER_ROUTE_PATHS } from '@modules/finance/general-ledger/routes/generalLedgerRoutePaths';

let renderedConfig: EnterpriseListDetailsConfig<LedgerChartOfAccountsRecord>;
vi.mock('@patterns/list-details/ListDetailsPage', () => ({
  ListDetailsPage: ({ config }: { config: typeof renderedConfig }) => {
    renderedConfig = config;
    return null;
  },
}));
const navigate = vi.fn();
vi.mock('react-router-dom', async (original) => ({
  ...(await original<typeof import('react-router-dom')>()),
  useNavigate: () => navigate,
}));
vi.mock('@core/auth/useAuth', () => ({ useAuth: () => ({ hasPermission: () => true }) }));
vi.mock('@core/localization/useAppTranslation', () => ({
  useAppTranslation: () => ({
    t: (key: string, fallback?: string | Record<string, string>) =>
      typeof fallback === 'string' ? fallback : (fallback?.defaultValue ?? key),
    i18n: { language: 'en' },
  }),
}));
vi.mock('@core/api/apiClient', () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

const chart: LedgerChartOfAccountsRecord = {
  id: '5',
  recId: 5,
  name: 'KCG',
  description: 'Kabbani Construction Group',
  mainAccountFormatMask: '########',
};

const account = (recId: number, mainAccountId: string, chartRecId: number) => ({
  recId,
  mainAccountId,
  name: `Account ${mainAccountId}`,
  type: 1,
  accountCategoryRef: 0,
  ledgerChartOfAccounts: chartRecId,
});

beforeEach(() => {
  useCompanyStore.setState({ currentCompany: 'hbmc' });
  vi.mocked(apiClient.get).mockImplementation(async (url: string) => {
    if (url === '/v1/MainAccount')
      return {
        data: {
          success: true,
          data: [account(2, '11000000', 5), account(1, '10000000', 5), account(3, '20000000', 9)],
        },
      };
    if (url === '/v1/MainAccount/manual-entry') return { data: { success: true, data: {} } };
    return { data: { success: true, data: [] } };
  });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const renderPage = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter>
        <LedgerChartOfAccountsPage />
      </MemoryRouter>
    </QueryClientProvider>
  );

describe('Chart of accounts page', () => {
  it('matches main accounts to the mask the way D365 does', () => {
    expect(matchesMainAccountMask('10000000', '')).toBe(true);
    expect(matchesMainAccountMask('123', '###')).toBe(true);
    expect(matchesMainAccountMask('12A', '###')).toBe(false);
    expect(matchesMainAccountMask('CC-123', 'CC-###')).toBe(true);
    expect(matchesMainAccountMask('cc-123', 'CC-###')).toBe(true);
    expect(matchesMainAccountMask('AB-123', '&&-###')).toBe(true);
    expect(matchesMainAccountMask('1234', '###')).toBe(false);
  });

  it('requires a chart name and edits name, description and mask in the header', () => {
    renderPage();
    const draft = renderedConfig.createRecord();
    expect(renderedConfig.validate?.(draft)).toHaveProperty('name');
    expect(renderedConfig.validate?.({ ...draft, name: 'KCG' })).toEqual({});
    expect(
      renderedConfig.validate?.({ ...draft, name: 'KCG', mainAccountFormatMask: '## ##' })
    ).toHaveProperty('mainAccountFormatMask');
    expect(renderedConfig.headerFields.map((field) => field.id)).toEqual([
      'name',
      'description',
      'mainAccountFormatMask',
    ]);
    expect(renderedConfig.getPrimaryText(chart)).toBe('KCG');
    expect(renderedConfig.getSecondaryText?.(chart)).toBe('Kabbani Construction Group');
  });

  it('lists only the selected chart main accounts and opens New in the Main accounts form', async () => {
    renderPage();
    await waitFor(() => {
      const sections =
        typeof renderedConfig.sections === 'function'
          ? renderedConfig.sections({ record: chart, editing: false, onRecordChange: vi.fn() })
          : [];
      const grid = sections[0]?.content as React.ReactElement<{ children: React.ReactNode[] }>;
      const dataGrid = React.Children.toArray(grid.props.children).find(
        (child) => React.isValidElement(child) && 'rows' in (child.props as object)
      ) as React.ReactElement<{ rows: Array<{ mainAccountId: string }> }>;
      expect(dataGrid.props.rows.map((row) => row.mainAccountId)).toEqual(['10000000', '11000000']);
    });
    const sections =
      typeof renderedConfig.sections === 'function'
        ? renderedConfig.sections({ record: chart, editing: false, onRecordChange: vi.fn() })
        : [];
    const commands = sections[0]?.commands ?? [];
    expect(commands.find((c) => c.id === 'edit')?.disabled).toBe(true);
    commands.find((c) => c.id === 'new')?.onClick?.();
    expect(navigate).toHaveBeenCalledWith(
      GENERAL_LEDGER_ROUTE_PATHS.mainAccountsForChart(5, { mode: 'new' })
    );
    expect(navigate.mock.calls[0]?.[0]).toBe('/general-ledger/main-accounts?chart=5&mode=new');
  });

  it('sends the main account mask to the server', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: { success: true, data: { ...chart } } });
    await ledgerChartOfAccountsApi.create({ ...chart, recId: 0, mainAccountFormatMask: ' ### ' });
    expect(apiClient.post).toHaveBeenCalledWith(
      '/v1/LedgerChartOfAccounts',
      expect.objectContaining({ name: 'KCG', mainAccountFormatMask: '###' })
    );
  });
});
