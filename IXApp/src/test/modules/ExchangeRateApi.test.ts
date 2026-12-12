import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@core/api/apiClient';
import {
  exchangeRateApi,
  exchangeRatePairApi,
} from '@modules/finance/foundation/exchange-rate/api/exchangeRateApi';

vi.mock('@core/api/apiClient', () => ({
  apiClient: { get: vi.fn(), put: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));
beforeEach(() => vi.resetAllMocks());

describe('exchange rate persistence', () => {
  it('round trips an open-ended rate without losing its pair or concurrency metadata', async () => {
    const dto = {
      recId: 8,
      exchangeRateCurrencyPair: 42,
      exchangeRateValue: 3.75,
      validFrom: '2026-01-01T00:00:00',
      validTo: '0001-01-01T00:00:00',
      rowVersion: 'AQ==',
      dataAreaId: 'USMF',
    };
    vi.mocked(apiClient.get).mockResolvedValue({ data: { success: true, data: [dto] } });
    const [record] = await exchangeRateApi.list();
    expect(record.validTo).toBe('');
    vi.mocked(apiClient.put).mockImplementation(async (_path, payload) => ({
      data: { success: true, data: payload },
    }));
    await exchangeRateApi.update({ ...record, exchangeRateValue: 3.8 });
    expect(apiClient.put).toHaveBeenCalledWith('/v1/ExchangeRate/8', {
      ...dto,
      validFrom: '2026-01-01',
      exchangeRateValue: 3.8,
    });
  });

  it('persists the actual rate-type id and display factor, without sending a UI row id', async () => {
    vi.mocked(apiClient.post).mockImplementation(async (_path, payload) => ({
      data: { success: true, data: { ...(payload as object), recId: 42 } },
    }));
    const result = await exchangeRatePairApi.create({
      id: 'temporary',
      recId: 0,
      fromCurrencyCode: 'USD',
      toCurrencyCode: 'SAR',
      exchangeRateType: 7,
      exchangeRateDisplayFactor: 100,
    });
    expect(result.id).toBe('42');
    expect(apiClient.post).toHaveBeenCalledWith('/v1/ExchangeRateCurrencyPair', {
      recId: 0,
      fromCurrencyCode: 'USD',
      toCurrencyCode: 'SAR',
      exchangeRateType: 7,
      exchangeRateDisplayFactor: 100,
    });
  });
});
