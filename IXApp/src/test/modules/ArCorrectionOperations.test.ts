import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@core/api/apiClient';
import { freeTextInvoiceApi } from '@modules/finance/accounts-receivable/free-text-invoice/api/freeTextInvoiceApi';
import { custPaymentApi } from '@modules/finance/accounts-receivable/payment/api/custPaymentApi';
import { returnProgress } from '@modules/finance/accounts-receivable/return-order/components/returnProgress';
import type { SalesOrderLineRecord } from '@modules/finance/accounts-receivable/sales-order/api/salesOrderLinesApi';

vi.mock('@core/api/apiClient', () => ({ apiClient: { post: vi.fn() } }));
beforeEach(() => vi.clearAllMocks());
describe('AR correction contracts', () => {
  it('creates a linked correction without updating or posting the original', async () => {
    const input = {
      customerAccount: 'C1',
      invoiceDate: '2026-12-11',
      lines: [{ description: 'Service', quantity: 2, unitPrice: 100, ledgerDimension: 42 }],
    };
    vi.mocked(apiClient.post).mockResolvedValue({
      data: { success: true, data: { recId: 9, posted: false, lines: [] } },
    });
    expect(await freeTextInvoiceApi.correct(8, input)).toMatchObject({ id: '9', posted: false });
    expect(apiClient.post).toHaveBeenCalledExactlyOnceWith(
      '/v1/CustInvoiceTable/8/corrections',
      input
    );
  });
  it('sends the customer transaction identity, not the open-row identity, for a refund', async () => {
    const input = {
      custAccount: 'C1',
      bankAccountId: 'BANK',
      journalName: 'PAY',
      creditRecId: 81,
      refundDate: '2026-12-11',
      requestId: 'stable',
    };
    vi.mocked(apiClient.post).mockResolvedValue({
      data: { success: true, data: { journalNum: 'J1', voucher: 'V1', amount: 100 } },
    });
    await custPaymentApi.refund(input);
    expect(apiClient.post).toHaveBeenCalledExactlyOnceWith('/v1/customer-payments/refund', input);
  });
  it('encodes the selected journal and passes the reversal date', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({
      data: { success: true, data: { voucher: 'REV' } },
    });
    await custPaymentApi.reverse('PAY/001', '2026-12-11');
    expect(apiClient.post).toHaveBeenCalledExactlyOnceWith(
      '/v1/customer-payments/PAY%2F001/reverse',
      undefined,
      { params: { reversalDate: '2026-12-11' } }
    );
  });
  it('preserves refused posting messages', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({
      data: { success: false, message: 'Already reversed.' },
    });
    await expect(custPaymentApi.reverse('J1', '2026-12-11')).rejects.toThrow('Already reversed.');
  });
});

const codes = [
  { dispositionCodeId: 'RETURN', description: 'Credit', dispositionAction: 1 },
  { dispositionCodeId: 'CREDIT', description: 'Credit only', dispositionAction: 2 },
];
const line = (values: Partial<SalesOrderLineRecord> = {}) =>
  ({
    id: '81',
    quantity: -10,
    remainSalesPhysical: -4,
    remainSalesFinancial: -7,
    returnDispositionCodeId: 'RETURN',
    ...values,
  }) as SalesOrderLineRecord;
describe('resuming return orders', () => {
  it('receives only the remaining four units after a partial receipt', () => {
    expect(returnProgress([line()], codes)).toEqual({
      stage: 'receive',
      valid: true,
      receipts: [{ salesLineRecId: 81, qty: 4 }],
    });
  });
  it('continues at credit after all goods were received', () => {
    expect(returnProgress([line({ remainSalesPhysical: 0 })], codes)).toEqual({
      stage: 'credit',
      valid: true,
      receipts: [],
    });
  });
  it('skips physical receipt for credit-only disposition', () => {
    expect(returnProgress([line({ returnDispositionCodeId: 'CREDIT' })], codes)).toEqual({
      stage: 'credit',
      valid: true,
      receipts: [],
    });
  });
  it('does not receive credit-only lines in a mixed return', () => {
    expect(
      returnProgress([line(), line({ id: '82', returnDispositionCodeId: 'CREDIT' })], codes)
        .receipts
    ).toEqual([{ salesLineRecId: 81, qty: 4 }]);
  });
  it('recognizes completion and ignores cancelled lines', () => {
    expect(
      returnProgress(
        [
          line({ remainSalesPhysical: 0, remainSalesFinancial: 0 }),
          line({ salesStatus: 'Canceled' }),
        ],
        codes
      ).stage
    ).toBe('done');
  });
  it('blocks missing quantities, unknown dispositions and empty orders', () => {
    expect(returnProgress([line({ remainSalesPhysical: undefined })], codes).valid).toBe(false);
    expect(returnProgress([line({ returnDispositionCodeId: 'UNKNOWN' })], codes).valid).toBe(false);
    expect(returnProgress([], codes).valid).toBe(false);
  });
});
