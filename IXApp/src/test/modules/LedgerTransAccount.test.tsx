import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { LedgerTransAccount } from '@modules/finance/general-ledger/voucher/pages/LedgerTransAccount';
import { TransactionOrigin } from '@modules/finance/general-ledger/voucher/pages/TransactionOrigin';
import { AuditTrail } from '@modules/finance/general-ledger/voucher/pages/AuditTrail';
import { OriginalDocument } from '@modules/finance/general-ledger/voucher/pages/OriginalDocument';
import { AccountingSourceExplorer } from '@modules/finance/general-ledger/voucher/pages/AccountingSourceExplorer';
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

describe('Audit trail', () => {
  it('lists the posting that created the voucher', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        success: true,
        data: [
          {
            createdId: 4815271,
            type: 'SalesInvoice',
            description: '',
            createdBy: 'HBM0237',
            createdAt: '2026-02-19T22:38:43',
            journalNumber: 'HBMC-274818',
          },
        ],
      },
    });
    wrap(<AuditTrail />, GENERAL_LEDGER_ROUTE_PATHS.auditTrail('CINV-1', '2026-02-19'));
    expect(await screen.findByText('HBM0237')).toBeInTheDocument();
    expect(screen.getAllByText('Sales order - invoice').length).toBe(2);
  });
});

describe('Original document', () => {
  it('lists the invoice and its sales order for the voucher only', async () => {
    const invoice = {
      recId: 1,
      invoiceId: 'INV-26-00005890',
      invoiceAccount: 'C-0000001',
      invoicingName: '',
      salesId: 'SO-26-007685',
      workerId: '',
      workerName: '',
      projId: '',
      invoiceDate: '2026-02-19',
      ledgerVoucher: 'CINV-1',
      currencyCode: 'SAR',
      invoiceAmount: 2760,
      salesTaxAmount: 360,
      intercompanyCompanyId: '',
      intercompanyPosted: 0,
      eInvoiceLineSpecific: 0,
    };
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        success: true,
        data: [invoice, { ...invoice, recId: 2, invoiceId: 'INV-OTHER', ledgerVoucher: 'X' }],
      },
    });
    wrap(<OriginalDocument />, GENERAL_LEDGER_ROUTE_PATHS.originalDocument('CINV-1'));
    expect(await screen.findByText('INV-26-00005890')).toBeInTheDocument();
    expect(screen.getByText('SO-26-007685')).toBeInTheDocument();
    expect(screen.queryByText('INV-OTHER')).not.toBeInTheDocument();
  });
});

describe('Accounting source explorer', () => {
  it('totals the amounts of the voucher lines', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        success: true,
        data: [
          {
            recId: 1,
            journalNumber: 'HBMC-274818',
            voucher: 'CINV-1',
            transDate: '2026-02-19T00:00:00',
            yearClosed: false,
            ledgerAccount: '41000101-SAL-WHS-RIY',
            accountName: 'Revenue - Products',
            description: '',
            currencyCode: 'SAR',
            amountCur: -2400,
            amountMst: -2400,
            postingType: 'SalesRevenue',
            mainAccountId: '41000101',
            documentNumber: 'INV-26-00005890',
            documentDate: '2026-02-19T00:00:00',
          },
        ],
      },
    });
    wrap(
      <AccountingSourceExplorer />,
      GENERAL_LEDGER_ROUTE_PATHS.accountingSourceExplorer({ voucher: 'CINV-1' })
    );
    expect(await screen.findByText('INV-26-00005890')).toBeInTheDocument();
    expect(screen.getByText('TOTALS')).toBeInTheDocument();
    expect(screen.getAllByText('-2,400.00').length).toBeGreaterThan(0);
  });
});
