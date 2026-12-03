import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { CustStatistics } from '@modules/finance/accounts-receivable/customer/pages/CustStatistics';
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

describe('Customer statistics', () => {
  it('shows the last invoice, the general figures and the period rows', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        success: true,
        data: {
          accountNum: 'C-0000001',
          name: 'Sama Meza Trading Est',
          lastInvoiceDate: '2026-02-19T00:00:00',
          lastInvoice: 'INV-26-00005890',
          lastInvoiceAmount: 2760,
          lastPaymentDate: '2026-02-17T00:00:00',
          lastPaymentNumber: 'RV-1',
          lastPaymentAmount: 50000,
          created: '2025-01-10T10:53:14',
          modified: '2026-07-22T17:03:08',
          highestBalance: 4839570.16,
          averageInvoice: 38365.36,
          periods: [
            {
              period: 'Total',
              startDate: null,
              endDate: '2026-12-03T00:00:00',
              invoices: 146,
              invoiceTotal: 6135441,
              payments: 287,
              paymentTotal: 7970756,
              daysPayments: 161,
            },
          ],
        },
      },
    });
    render(
      <MemoryRouter initialEntries={['/accounts-receivable/CustStatistics/C-0000001']}>
        <QueryClientProvider
          client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
        >
          <Routes>
            <Route
              path="/accounts-receivable/CustStatistics/:accountNum"
              element={<CustStatistics />}
            />
          </Routes>
        </QueryClientProvider>
      </MemoryRouter>
    );
    expect(await screen.findByText('INV-26-00005890')).toBeInTheDocument();
    expect(screen.getByText('4,839,570.16')).toBeInTheDocument();
    expect(screen.getByText('6,135,441')).toBeInTheDocument();
    expect(apiClient.get).toHaveBeenCalledWith('/v1/party-statistics/customers/C-0000001', {
      signal: expect.anything(),
    });
  });

  it('adds Statistics to the Balance group only when a handler is given', () => {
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
    expect(ids(buildCustomerRibbonGroups((_, fallback) => fallback, base))).toEqual(['balance']);
    expect(
      ids(buildCustomerRibbonGroups((_, fallback) => fallback, { ...base, onStatistics: vi.fn() }))
    ).toEqual(['balance', 'statistics']);
  });
});
