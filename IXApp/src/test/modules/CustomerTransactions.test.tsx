import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { CustTrans } from '@modules/finance/accounts-receivable/customer/pages/CustTrans';
import { CustTransGlobal } from '@modules/finance/accounts-receivable/customer/pages/CustTransGlobal';
import { buildCustomerRibbonGroups } from '@modules/finance/accounts-receivable/customer/components/customerRibbon';
import { apiClient } from '@core/api/apiClient';
import '@core/localization/i18n';

vi.mock('@core/auth/useAuth', () => ({
  useAuth: () => ({ hasPermission: () => true }),
}));
vi.mock('@core/api/apiClient', () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));
beforeEach(() => vi.clearAllMocks());

const row = (overrides: { [key: string]: unknown; dataAreaId?: string }) => ({
  recId: 1,
  voucher: 'V-1',
  transactionType: 'Payment',
  transDate: '2026-01-13',
  invoice: '',
  description: '',
  amountCur: 100,
  balanceCur: 0,
  currencyCode: 'SAR',
  amountMst: 100,
  balanceMst: 0,
  department: 'WHS',
  costCenter: 'RIY',
  ...overrides,
});

function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <Routes>
          <Route path="/CustTrans/:accountNum" element={<CustTrans />} />
          <Route path="/CustTransGlobal/:accountNum" element={<CustTransGlobal />} />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>
  );
}

describe('customer transactions', () => {
  it('shows all transactions and narrows to open ones with Show', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        success: true,
        data: [
          row({ recId: 1, voucher: 'RV-1' }),
          row({
            recId: 2,
            voucher: 'CINV-2',
            transactionType: 'Sales',
            balanceCur: 50,
            balanceMst: 50,
          }),
        ],
      },
    });
    open('/CustTrans/C-1');
    expect(await screen.findByText('RV-1')).toBeInTheDocument();
    expect(screen.getByText('Sales order')).toBeInTheDocument();
    expect(screen.getByLabelText('Date')).toBeDisabled();

    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Show' }));
    fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: 'Open' }));
    await waitFor(() => expect(screen.queryByText('RV-1')).not.toBeInTheDocument());
    expect(screen.getByText('CINV-2')).toBeInTheDocument();
    expect(screen.getByLabelText('Date')).toBeEnabled();
  });

  it('reads global transactions with account and legal entity, and filters by company', async () => {
    vi.mocked(apiClient.get).mockImplementation(async (_url, config) => {
      const companies = (config?.params as { companies: string[] }).companies;
      const rows = [
        row({ recId: 1, voucher: 'RV-DAT', dataAreaId: 'dat', accountNum: 'C-1' }),
        row({ recId: 1, voucher: 'RV-HBMC', dataAreaId: 'hbmc', accountNum: 'C-9' }),
      ].filter((item) => companies.length === 0 || companies.includes(item.dataAreaId ?? ''));
      return {
        data: {
          success: true,
          data: {
            companies: ['dat', 'hbmc'],
            selectedCompanies: companies.length ? companies : ['dat', 'hbmc'],
            rows,
          },
        },
      };
    });
    open('/CustTransGlobal/C-1');
    expect(await screen.findByText('RV-HBMC')).toBeInTheDocument();
    expect(screen.getByText('RV-DAT')).toBeInTheDocument();
    expect(screen.getByText('C-9')).toBeInTheDocument();
    expect(apiClient.get).toHaveBeenCalledWith(
      '/v1/CustTrans/global-transactions',
      expect.objectContaining({ params: { accountNum: 'C-1', companies: [] } })
    );
    const company = screen.getByRole('combobox', { name: 'Company' });
    expect(company).toHaveTextContent('dat;hbmc');

    fireEvent.mouseDown(company);
    fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: 'dat' }));
    expect(await screen.findByText('RV-HBMC')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('RV-DAT')).not.toBeInTheDocument());
    expect(apiClient.get).toHaveBeenLastCalledWith(
      '/v1/CustTrans/global-transactions',
      expect.objectContaining({ params: { accountNum: 'C-1', companies: ['hbmc'] } })
    );
  });

  it('adds Global transactions to the customer ribbon Transactions group', () => {
    const onGlobalTransactions = vi.fn();
    const groups = buildCustomerRibbonGroups((_key, fallback) => fallback, {
      saved: true,
      hasParty: true,
      canReadBalances: true,
      onContacts: vi.fn(),
      onBalance: vi.fn(),
      onTransactions: vi.fn(),
      onGlobalTransactions,
      onOpenTransactions: vi.fn(),
      onAttachments: vi.fn(),
    });
    const transactions = groups.find((group) => group.id === 'transactions');
    expect(transactions?.actions.map((action) => action.label)).toEqual([
      'Transactions',
      'Global transactions',
      'Open transactions',
    ]);
    transactions?.actions[1]?.onClick?.();
    expect(onGlobalTransactions).toHaveBeenCalled();
  });
});
