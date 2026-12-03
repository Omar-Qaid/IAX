import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { LedgerTransAccount } from '@modules/finance/general-ledger/voucher/pages/LedgerTransAccount';
import { TransactionOrigin } from '@modules/finance/general-ledger/voucher/pages/TransactionOrigin';
import { GENERAL_LEDGER_ROUTE_PATHS } from '@modules/finance/general-ledger/routes/generalLedgerRoutePaths';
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

const wrap = (ui: React.ReactElement, path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        {ui}
      </QueryClientProvider>
    </MemoryRouter>
  );

describe('Transactions for a main account', () => {
  it('loads the posted lines of the main account', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        success: true,
        data: [
          {
            recId: 1,
            journalNumber: 'HBMC-277001',
            voucher: 'CINV-VC-26-1',
            transDate: '2026-02-25T00:00:00',
            yearClosed: false,
            ledgerAccount: '41000101-SAL-PRJ-JED',
            accountName: 'Revenue - Products',
            description: '',
            currencyCode: 'SAR',
            amountCur: -1415,
            amountMst: -1415,
            postingType: 'Sales',
          },
        ],
      },
    });
    wrap(<LedgerTransAccount />, GENERAL_LEDGER_ROUTE_PATHS.ledgerTransAccount('41000101'));
    expect(await screen.findByText('41000101-SAL-PRJ-JED')).toBeInTheDocument();
    expect(screen.getAllByText('Transactions for 41000101').length).toBeGreaterThan(0);
    expect(apiClient.get).toHaveBeenCalledWith(
      '/v1/LedgerTransVoucher',
      expect.objectContaining({ params: expect.objectContaining({ mainAccount: '41000101' }) })
    );
  });
});

describe('Transaction origin', () => {
  it('lists each source of the voucher with its table', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        success: true,
        data: [
          {
            id: 'T1',
            accountType: 'SalesTax',
            voucher: 'CINV-VC-26-1',
            transDate: '2026-02-19T00:00:00',
            account: 'Vat15%',
            name: 'Vat 15%',
            description: '',
            currencyCode: 'SAR',
            amountCur: -360,
            amountMst: -360,
            amountReporting: 0,
            table: 'TaxTrans',
          },
        ],
      },
    });
    wrap(
      <TransactionOrigin />,
      GENERAL_LEDGER_ROUTE_PATHS.transactionOrigin('CINV-VC-26-1', '2026-02-19T00:00:00')
    );
    expect(await screen.findByText('Posted sales tax')).toBeInTheDocument();
    expect(screen.getByText('Sales tax')).toBeInTheDocument();
    expect(apiClient.get).toHaveBeenCalledWith('/v1/LedgerTransVoucher/origin', {
      params: { voucher: 'CINV-VC-26-1', transDate: '2026-02-19' },
      signal: expect.anything(),
    });
  });
});
