import React from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@test/testUtils';
import { queryClient } from '@core/api/queryClient';
import { ApiError } from '@core/api/apiError';
import { CustRefundDrawer } from '@modules/finance/accounts-receivable/payment/components/CustRefundDrawer';
import { CustPaymentReversalDrawer } from '@modules/finance/accounts-receivable/payment/components/CustPaymentReversalDrawer';
import { FreeTextInvoiceCorrectionDrawer } from '@modules/finance/accounts-receivable/free-text-invoice/details/FreeTextInvoiceCorrectionDrawer';
import { newInvoice } from '@modules/finance/accounts-receivable/free-text-invoice/details/freeTextInvoiceModel';
import { custPaymentApi } from '@modules/finance/accounts-receivable/payment/api/custPaymentApi';
import { freeTextInvoiceApi } from '@modules/finance/accounts-receivable/free-text-invoice/api/freeTextInvoiceApi';
import { custOpenTransApi } from '@modules/finance/accounts-receivable/settlement/api/custOpenTransApi';

const state = vi.hoisted(() => ({ permitted: true, navigate: vi.fn(), names: vi.fn() }));
vi.mock('@core/auth/useAuth', () => ({
  useAuth: () => ({ hasPermission: () => state.permitted }),
}));
vi.mock('@core/company/useCompanyStore', () => ({
  useCompanyStore: (select: (s: { currentCompany: string }) => unknown) =>
    select({ currentCompany: 'dat' }),
}));
vi.mock('react-router-dom', async (original) => ({
  ...(await original<typeof import('react-router-dom')>()),
  useNavigate: () => state.navigate,
}));
vi.mock('@modules/finance/accounts-receivable/payment/api/custPaymentApi', () => ({
  custPaymentApi: { refund: vi.fn(), reverse: vi.fn(), bankAccounts: vi.fn() },
}));
vi.mock('@modules/finance/accounts-receivable/free-text-invoice/api/freeTextInvoiceApi', () => ({
  freeTextInvoiceApi: { correct: vi.fn() },
}));
vi.mock('@modules/finance/accounts-receivable/settlement/api/custOpenTransApi', () => ({
  custOpenTransApi: { load: vi.fn() },
}));
vi.mock('@modules/finance/general-ledger/journal/api/ledgerJournalApi', () => ({
  ledgerJournalApiFor: () => ({ names: state.names }),
}));

beforeEach(() => {
  queryClient.clear();
  vi.clearAllMocks();
  state.permitted = true;
  state.names.mockResolvedValue([{ journalName: 'PAY', name: 'Customer payments' }]);
  vi.mocked(custPaymentApi.bankAccounts).mockResolvedValue([
    { accountId: 'BANK', name: 'Bank', currencyCode: 'SAR' },
    { accountId: 'USD', name: 'Dollar bank', currencyCode: 'USD' },
  ]);
  vi.mocked(custOpenTransApi.load).mockResolvedValue({
    transactions: [
      {
        recId: 4,
        transRecId: 40,
        invoice: 'CN-40',
        currencyCode: 'SAR',
        amountCur: -125,
        transDate: '2026-01-01',
        prepayment: false,
      },
      {
        recId: 5,
        transRecId: 50,
        invoice: 'ADVANCE',
        currencyCode: 'SAR',
        amountCur: -50,
        transDate: '2026-01-01',
        prepayment: true,
      },
      {
        recId: 6,
        transRecId: 60,
        invoice: 'DEBIT',
        currencyCode: 'SAR',
        amountCur: 500,
        transDate: '2026-01-01',
        prepayment: false,
      },
    ],
  } as Awaited<ReturnType<typeof custOpenTransApi.load>>);
});
async function choose(label: string, option: RegExp) {
  const field = await screen.findByRole('combobox', { name: label });
  await waitFor(() => expect(field).not.toHaveAttribute('aria-disabled', 'true'));
  fireEvent.mouseDown(field);
  fireEvent.click(await screen.findByRole('option', { name: option }));
}
async function fillRefund() {
  await choose('Open credit', /CN-40/);
  await choose('Bank account', /BANK/);
  await choose('Journal name', /PAY/);
}
it('refunds the selected credit once and retains the exact request after a lost response', async () => {
  vi.mocked(custPaymentApi.refund)
    .mockRejectedValueOnce(new Error('Connection lost'))
    .mockResolvedValue({ journalNum: 'J1', voucher: 'V1', amount: 125 });
  render(<CustRefundDrawer accountNum="C1" onClose={vi.fn()} />);
  await fillRefund();
  const button = screen.getByRole('button', { name: 'Post refund' });
  fireEvent.click(button);
  fireEvent.click(button);
  expect(await screen.findByText('Connection lost')).toBeInTheDocument();
  expect(custPaymentApi.refund).toHaveBeenCalledTimes(1);
  fireEvent.click(button);
  expect(await screen.findByText(/J1 \/ V1/)).toBeInTheDocument();
  const calls = vi.mocked(custPaymentApi.refund).mock.calls;
  expect(calls[0][0]).toEqual(calls[1][0]);
  expect(calls[0][0]).toMatchObject({
    custAccount: 'C1',
    creditRecId: 40,
    bankAccountId: 'BANK',
    journalName: 'PAY',
  });
  expect(button).toBeDisabled();
});
it('allows correcting refund fields after a definitive server refusal', async () => {
  vi.mocked(custPaymentApi.refund).mockRejectedValue(new ApiError('Period is closed', 422));
  render(<CustRefundDrawer accountNum="C1" onClose={vi.fn()} />);
  await fillRefund();
  fireEvent.click(screen.getByRole('button', { name: 'Post refund' }));
  expect(await screen.findByText('Period is closed')).toBeInTheDocument();
  expect(screen.getByLabelText('Refund date')).toBeEnabled();
});
it('uses the selected journal for reversal and shows a refusal without reporting success', async () => {
  vi.mocked(custPaymentApi.reverse).mockRejectedValue(new ApiError('Already reversed', 422));
  render(<CustPaymentReversalDrawer journalNum="PAY-7" onClose={vi.fn()} />);
  fireEvent.change(screen.getByLabelText('Reversal date'), { target: { value: '2026-12-11' } });
  fireEvent.click(screen.getByRole('button', { name: 'Reverse customer payment' }));
  expect(await screen.findByText('Already reversed')).toBeInTheDocument();
  expect(custPaymentApi.reverse).toHaveBeenCalledWith('PAY-7', '2026-12-11');
  expect(screen.queryByText('Payment reversed.')).not.toBeInTheDocument();
});
it('creates an editable correction preserving accounts, currency and dimensions', async () => {
  const invoice = {
    ...newInvoice('C1'),
    recId: 8,
    posted: true,
    invoiceId: 'FT-8',
    invoiceDate: '2026-01-01',
    invoiceAccount: 'C2',
    currencyCode: 'SAR',
    defaultDimension: 55,
  };
  invoice.lines[0] = {
    ...invoice.lines[0],
    description: 'Service',
    quantity: 2,
    unitPrice: 100,
    ledgerDimension: 7,
    defaultDimension: 56,
  };
  vi.mocked(freeTextInvoiceApi.correct).mockResolvedValue({
    ...invoice,
    id: '9',
    recId: 9,
    posted: false,
  });
  render(<FreeTextInvoiceCorrectionDrawer invoice={invoice} company="dat" onClose={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Create correction' }));
  await waitFor(() =>
    expect(state.navigate).toHaveBeenCalledWith(
      '/accounts-receivable/free-text-invoices/9?edit=true'
    )
  );
  expect(freeTextInvoiceApi.correct).toHaveBeenCalledWith(
    8,
    expect.objectContaining({
      customerAccount: 'C1',
      invoiceAccount: 'C2',
      currencyCode: 'SAR',
      defaultDimension: 55,
      lines: [
        expect.objectContaining({
          quantity: 2,
          unitPrice: 100,
          ledgerDimension: 7,
          defaultDimension: 56,
        }),
      ],
    })
  );
});
it('does not allow reversal without posting permission', () => {
  state.permitted = false;
  render(<CustPaymentReversalDrawer journalNum="PAY-7" onClose={vi.fn()} />);
  expect(screen.getByRole('button', { name: 'Reverse customer payment' })).toBeDisabled();
  expect(custPaymentApi.reverse).not.toHaveBeenCalled();
});
