import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { CustAgingStatistics } from '@modules/finance/accounts-receivable/customer/pages/CustAgingStatistics';
import { buildCustomerRibbonGroups } from '@modules/finance/accounts-receivable/customer/components/customerRibbon';
import { apiClient } from '@core/api/apiClient';
import { useCompanyStore } from '@core/company/useCompanyStore';
import '@core/localization/i18n';

vi.mock('@core/auth/useAuth', () => ({
  useAuth: () => ({ hasPermission: () => true }),
}));
vi.mock('@core/api/apiClient', () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

beforeEach(() => {
  vi.clearAllMocks();
  useCompanyStore.setState({ currentCompany: 'hbmc' });
});

const period = (name: string, invoices: number, payments: number) => ({
  period: name,
  startDate: name === '120+' ? null : '2026-11-04T00:00:00',
  endDate: name === 'Current' ? null : '2026-12-03T00:00:00',
  openInvoices: invoices,
  openPayments: payments,
  balance: invoices + payments,
});

describe('Customer aging statistics', () => {
  it('lists the aging periods with the Total row last', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        success: true,
        data: {
          accountNum: 'C-0000001',
          name: 'Sama Meza Trading Est',
          asOfDate: '2026-12-03T00:00:00',
          agingPeriodDefinition: 'Standard',
          periods: [period('120+', 1250000.5, -40000), period('Current', 2760, 0)],
          total: period('Total', 1252760.5, -40000),
        },
      },
    });
    render(
      <MemoryRouter initialEntries={['/accounts-receivable/CustAgingStatistics/C-0000001']}>
        <QueryClientProvider
          client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
        >
          <Routes>
            <Route
              path="/accounts-receivable/CustAgingStatistics/:accountNum"
              element={<CustAgingStatistics />}
            />
          </Routes>
        </QueryClientProvider>
      </MemoryRouter>
    );
    expect(await screen.findByText('1,250,000.50')).toBeInTheDocument();
    expect(screen.getByText('1,212,760.50')).toBeInTheDocument();
    expect(screen.getByText('120+')).toBeInTheDocument();
    expect(apiClient.get).toHaveBeenCalledWith('/v1/party-aging/customers/C-0000001', {
      params: { criteria: 'TransactionDate' },
      signal: expect.anything(),
    });
  });

  it('adds Aging to the Balance group only when a handler is given', () => {
    const base = {
      saved: true,
      hasParty: true,
      canReadBalances: true,
      onContacts: vi.fn(),
      onBalance: vi.fn(),
      onAttachments: vi.fn(),
    };
    const ids = (groups: ReturnType<typeof buildCustomerRibbonGroups>) =>
      groups.find((group) => group.id === 'balance')!.actions.map((action) => action.id);
    expect(
      ids(
        buildCustomerRibbonGroups((_, fallback) => fallback, {
          ...base,
          onStatistics: vi.fn(),
          onAging: vi.fn(),
        })
      )
    ).toEqual(['balance', 'statistics', 'aging']);
  });
});
