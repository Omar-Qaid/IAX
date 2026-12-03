import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@core/api/apiClient';
import {
  vendorParametersApi,
  vendorParameterValues,
} from '@modules/finance/accounts-payable/parameters/api/vendorParametersApi';
import { cashDiscountApi } from '@modules/finance/accounts-receivable/setup/api/cashDiscountApi';
import {
  paymentScheduleApi,
  paymentScheduleLineApi,
} from '@modules/finance/accounts-receivable/setup/api/paymentScheduleApi';
import {
  customerPaymentMethodSource,
  customerPaymentMethodValues,
} from '@modules/finance/accounts-receivable/setup/components/customerPaymentMethodFields';

vi.mock('@core/api/apiClient', () => ({
  apiClient: { get: vi.fn(), put: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));
beforeEach(() => vi.resetAllMocks());
describe('reference setup API contracts', () => {
  it('scopes vendor parameters to the company singleton and preserves server metadata', async () => {
    const record = {
      recId: 7,
      key: 0,
      dataAreaId: 'USMF',
      rowVersion: 'AQ==',
      partition: 44,
      mandatoryTaxGroup: 1,
      useInvoiceMatching: 1,
    };
    vi.mocked(apiClient.get).mockResolvedValue({
      data: { success: true, data: [{ ...record, dataAreaId: 'DEMF' }, record] },
    });
    expect(await vendorParametersApi.get('USMF')).toEqual(record);
    vi.mocked(apiClient.put).mockImplementation(async (_path, payload) => ({
      data: { success: true, data: payload },
    }));
    const saved = await vendorParametersApi.save(record, {
      ...vendorParameterValues(record),
      mandatoryTaxGroup: false,
      postingProfile: 'GEN',
    });
    expect(saved).toMatchObject({ ...record, mandatoryTaxGroup: 0, postingProfile: 'GEN' });
    expect(apiClient.put).toHaveBeenCalledWith(
      '/v1/VendParameters/7',
      expect.objectContaining({ partition: 44, rowVersion: 'AQ==' }),
      { headers: { 'X-Company': 'USMF' } }
    );
  });
  it('rejects ambiguous company singleton records', async () => {
    const record = { recId: 7, key: 0, dataAreaId: 'USMF' };
    vi.mocked(apiClient.get).mockResolvedValue({
      data: { success: true, data: [record, { ...record, recId: 8 }] },
    });
    await expect(vendorParametersApi.get('USMF')).rejects.toThrow('Multiple');
  });
  it('does not accept a save response belonging to another company', async () => {
    const record = { recId: 7, key: 0, dataAreaId: 'USMF' };
    vi.mocked(apiClient.put).mockResolvedValue({
      data: { success: true, data: { ...record, dataAreaId: 'DEMF' } },
    });
    await expect(vendorParametersApi.save(record, vendorParameterValues(record))).rejects.toThrow(
      'Invalid'
    );
  });
  it('preserves cash discount posting and concurrency data while changing the percentage', async () => {
    const dto = {
      recId: 1,
      cashDiscCode: 'DISC',
      description: 'Discount',
      discPct: 2,
      numOfMonths: 0,
      numOfDays: 7,
      cashDiscLedgerDimension: 52,
      rowVersion: 'AQ==',
    };
    vi.mocked(apiClient.get).mockResolvedValue({ data: { success: true, data: [dto] } });
    vi.mocked(apiClient.put).mockImplementation(async (_path, payload) => ({
      data: { success: true, data: payload },
    }));
    const [record] = await cashDiscountApi.list();
    await cashDiscountApi.update({ ...record, discPct: 5 });
    expect(apiClient.put).toHaveBeenCalledWith('/v1/CashDisc/1', { ...dto, discPct: 5 });
  });
  it.each([
    ['/v1/PaymSched', paymentScheduleApi],
    ['/v1/PaymSchedLine', paymentScheduleLineApi],
  ] as const)('does not send UI identity to %s', async (endpoint, api) => {
    const dto = { recId: 3, name: 'MONTHLY', rowVersion: 'AQ==', untouched: 18 };
    vi.mocked(apiClient.get).mockResolvedValue({ data: { success: true, data: [dto] } });
    vi.mocked(apiClient.put).mockImplementation(async (_path, payload) => ({
      data: { success: true, data: payload },
    }));
    if (api === paymentScheduleApi) {
      const [record] = await paymentScheduleApi.list();
      await paymentScheduleApi.update(record);
    } else {
      const [record] = await paymentScheduleLineApi.list();
      await paymentScheduleLineApi.update(record);
    }
    expect(apiClient.put).toHaveBeenCalledWith(`${endpoint}/3`, dto);
  });
  it('maps customer payment flags and leaves generated file counters untouched', () => {
    const dto = {
      recId: 3,
      isSepa: 1,
      directDebit: 0,
      bridgingAccountByBank: 1,
      useGerImport: 0,
      useGerConfiguration: 1,
      typeOfDraft: 2,
      lastSequenceNumber: 51,
      lastSequenceNumDate: '2026-12-03T10:00:00',
      unknownSetting: 89,
    };
    const values = customerPaymentMethodValues(dto);
    expect(values.isSepa).toBe(true);
    expect(customerPaymentMethodSource(dto, { ...values, lastSequenceNumber: 999 })).toEqual(dto);
  });
});
