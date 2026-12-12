import { createEntityApi } from '@core/api/createEntityApi';

export interface ExchangeRatePair extends Record<string, unknown> {
  id: string;
  recId: number;
  fromCurrencyCode: string;
  toCurrencyCode: string;
  exchangeRateType: number;
  exchangeRateDisplayFactor: number;
}
export interface ExchangeRate extends Record<string, unknown> {
  id: string;
  recId: number;
  exchangeRateCurrencyPair: number;
  exchangeRateValue: number;
  validFrom: string;
  validTo: string;
}

function entityApi<T extends { id: string; recId: number }>(endpoint: string) {
  return createEntityApi<Omit<T, 'id'>, T>({
    endpoint: `/v1/${endpoint}`,
    resourceName: endpoint,
    toRecord: (dto) => ({ ...dto, id: String(dto.recId) }) as T,
    toDto: ({ id: _id, ...dto }) => dto,
  });
}

export const exchangeRatePairApi = entityApi<ExchangeRatePair>('ExchangeRateCurrencyPair');
export const exchangeRateApi = createEntityApi<Omit<ExchangeRate, 'id'>, ExchangeRate>({
  endpoint: '/v1/ExchangeRate',
  resourceName: 'exchange rates',
  toRecord: (dto) =>
    ({
      ...dto,
      id: String(dto.recId),
      validFrom: String(dto.validFrom).slice(0, 10),
      validTo: String(dto.validTo ?? '').startsWith('0001-01-01')
        ? ''
        : String(dto.validTo ?? '').slice(0, 10),
    }) as ExchangeRate,
  toDto: ({ id: _id, ...dto }) => ({ ...dto, validTo: dto.validTo || '0001-01-01T00:00:00' }),
});
