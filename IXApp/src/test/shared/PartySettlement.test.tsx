import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { CustTrans } from '@modules/finance/accounts-receivable/customer/pages/CustTrans';
import { CustSettlement } from '@modules/finance/accounts-receivable/customer/pages/CustSettlement';
import { apiClient } from '@core/api/apiClient';
import { useCompanyStore } from '@core/company/useCompanyStore';
import {
  UndoSettlementDrawer,
  ViewSettlementsDrawer,
  type PartySettlementRow,
} from '@modules/Shared/components/party-settlement';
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

const ok = (data: unknown) => ({ data: { success: true, data } });

const settlement = (overrides: Partial<PartySettlementRow>): PartySettlementRow => ({
  recId: 1,
  settlementVoucher: 'SET-1',
  settlementDate: '2026-11-20T00:00:00',
  accountNum: 'C-0000001',
  company: 'HBMC',
  transRecId: 10,
  voucher: 'CINV-1',
  invoice: 'INV-1',
  transactionType: 'Sales',
  transDate: '2026-11-01T00:00:00',
  dueDate: '2026-12-01T00:00:00',
  currencyCode: 'SAR',
  amountSettledCur: 100,
  amountSettledMst: 100,
  cashDiscountUsed: 0,
  exchangeAdjustment: 0,
  offsetRecId: 20,
  offsetVoucher: 'RV-1',
  offsetInvoice: '',
  offsetAccountNum: 'C-0000001',
  offsetCompany: 'HBMC',
  offsetCurrencyCode: 'SAR',
  offsetAmountCur: -100,
  createdBy: 'HBM0170',
  canBeReversed: true,
  ...overrides,
});

const wrap = (ui: React.ReactElement, path = '/') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        {ui}
      </QueryClientProvider>
    </MemoryRouter>
  );

describe('View settlements', () => {
  it('lists the transaction and the transactions settled against it', async () => {
    vi.mocked(apiClient.get).mockResolvedValue(
      ok([
        {
          recId: 10,
          isSelected: true,
          voucher: 'CINV-1',
          invoice: 'INV-1',
          transactionType: 'Sales',
          transDate: '2026-11-01',
          settlementDate: '2026-11-20',
          currencyCode: 'SAR',
          documentAmountCur: 2760,
          amountSettledCur: 100,
          amountSettledMst: 100,
          balanceCur: 2660,
          paymentReference: '',
          company: 'HBMC',
        },
        {
          recId: 20,
          isSelected: false,
          voucher: 'RV-1',
          invoice: '',
          transactionType: 'Payment',
          transDate: '2026-11-20',
          settlementDate: '2026-11-20',
          currencyCode: 'SAR',
          documentAmountCur: -100,
          amountSettledCur: -100,
          amountSettledMst: -100,
          balanceCur: 0,
          paymentReference: 'REF-7',
          company: 'HBMC',
        },
      ])
    );
    const onViewHistory = vi.fn();
    wrap(
      <ViewSettlementsDrawer
        open
        role="customer"
        accountNum="C-0000001"
        transRecId={10}
        caption="CINV-1 : Sama Meza Trading Est"
        onClose={vi.fn()}
        onViewHistory={onViewHistory}
      />
    );
    expect(await screen.findByText('RV-1')).toBeInTheDocument();
    expect(screen.getByText('REF-7')).toBeInTheDocument();
    expect(apiClient.get).toHaveBeenCalledWith(
      '/v1/party-settlements/customers/C-0000001/transactions/10',
      expect.anything()
    );
    fireEvent.click(screen.getByRole('button', { name: 'View history' }));
    expect(onViewHistory).toHaveBeenCalled();
  });
});

describe('Undo settlement', () => {
  it('reverses each marked settlement voucher once, on the latest settlement date', async () => {
    vi.mocked(apiClient.get).mockResolvedValue(
      ok([
        settlement({ recId: 1, transRecId: 10, voucher: 'CINV-1' }),
        settlement({ recId: 2, transRecId: 20, voucher: 'RV-1', amountSettledCur: -100 }),
      ])
    );
    vi.mocked(apiClient.post).mockResolvedValue(ok({ reversalVoucher: 'SET-2' }));
    const onReversed = vi.fn();
    wrap(
      <UndoSettlementDrawer
        open
        role="customer"
        accountNum="C-0000001"
        canReverse
        onClose={vi.fn()}
        onReversed={onReversed}
      />
    );
    const reverse = screen.getByRole('button', { name: 'Reverse' });
    await screen.findByText('CINV-1');
    expect(vi.mocked(apiClient.get).mock.calls[0][1]).toMatchObject({
      params: { reversibleOnly: true },
    });
    expect(reverse).toBeDisabled();

    const marks = screen.getAllByRole('checkbox', { name: 'Mark SET-1' });
    fireEvent.click(marks[0]);
    // Both rows of the voucher are marked: a settlement voucher is reversed as a whole.
    await waitFor(() => expect(marks[1]).toBeChecked());
    expect(reverse).toBeEnabled();
    fireEvent.click(reverse);

    await waitFor(() => expect(onReversed).toHaveBeenCalled());
    expect(apiClient.post).toHaveBeenCalledTimes(1);
    expect(apiClient.post).toHaveBeenCalledWith(
      '/v1/customer-settlements/SET-1/reverse',
      undefined,
      {
        params: { reversalDate: '2026-11-20' },
      }
    );
    expect(await screen.findByText(/SET-1/, { selector: '.MuiAlert-message' })).toBeInTheDocument();
  });

  it('keeps Reverse disabled without the post permission', async () => {
    vi.mocked(apiClient.get).mockResolvedValue(ok([settlement({})]));
    wrap(
      <UndoSettlementDrawer
        open
        role="vendor"
        accountNum="V-0001"
        canReverse={false}
        onClose={vi.fn()}
      />
    );
    await screen.findByText('CINV-1');
    expect(vi.mocked(apiClient.get).mock.calls[0][0]).toBe('/v1/party-settlements/vendors/V-0001');
    expect(screen.getAllByRole('checkbox', { name: 'Mark SET-1' })[0]).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Reverse' })).toBeDisabled();
  });
});

describe('Settlement history page', () => {
  it('shows the settlements of the transaction named in the link', async () => {
    vi.mocked(apiClient.get).mockResolvedValue(ok([settlement({})]));
    render(
      <MemoryRouter initialEntries={['/CustSettlement/C-0000001?transRecId=10&subject=CINV-1']}>
        <QueryClientProvider
          client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
        >
          <Routes>
            <Route path="/CustSettlement/:accountNum" element={<CustSettlement />} />
          </Routes>
        </QueryClientProvider>
      </MemoryRouter>
    );
    expect(await screen.findByText('RV-1')).toBeInTheDocument();
    expect(apiClient.get).toHaveBeenCalledWith('/v1/party-settlements/customers/C-0000001', {
      params: { transRecId: 10, fromDate: undefined, toDate: undefined, reversibleOnly: undefined },
      signal: expect.anything(),
    });
    expect(screen.getByText('HBM0170')).toBeInTheDocument();
  });
});

describe('customer transactions settlement commands', () => {
  it('offers Settle transactions, Undo settlement and Settlement history under Settlement', async () => {
    vi.mocked(apiClient.get).mockResolvedValue(ok([]));
    render(
      <MemoryRouter initialEntries={['/CustTrans/C-0000001']}>
        <QueryClientProvider
          client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
        >
          <Routes>
            <Route path="/CustTrans/:accountNum" element={<CustTrans />} />
          </Routes>
        </QueryClientProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: 'View settlements' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Settlement' }));
    const menu = await screen.findByRole('menu');
    expect(within(menu).getByText('Settle transactions')).toBeInTheDocument();
    expect(within(menu).getByText('Undo settlement')).toBeInTheDocument();
    expect(within(menu).getByText('Settlement history')).toBeInTheDocument();
  });
});
