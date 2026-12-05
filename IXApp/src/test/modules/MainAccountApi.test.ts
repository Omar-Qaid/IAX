import { beforeEach, expect, it, vi } from 'vitest';
import { apiClient } from '@core/api/apiClient';
import { mainAccountApi, type MainAccountRecord } from '@modules/finance/general-ledger/main-account/api/mainAccountApi';

vi.mock('@core/api/apiClient', () => ({ apiClient: { get: vi.fn(), put: vi.fn() } }));

const account = {
  recId: 12,
  mainAccountId: '110100',
  name: 'Cash',
  ledgerChartOfAccounts: 4,
} as MainAccountRecord;

beforeEach(() => vi.clearAllMocks());

it('loads the selected company manual-entry override with main accounts', async () => {
  vi.mocked(apiClient.get).mockImplementation(async (url) => ({
    data: url === '/v1/MainAccount/manual-entry'
      ? { success: true, data: { '12': true } }
      : { success: true, data: [account] },
  }) as never);

  const records = await mainAccountApi.list();
  expect(records[0]).toMatchObject({ id: '12', doNotAllowManualEntry: true });
});

it('saves the company manual-entry setting after the account', async () => {
  vi.mocked(apiClient.put).mockImplementation(async (url) => ({
    data: { success: true, data: url.endsWith('/manual-entry') ? true : account },
  }) as never);

  await mainAccountApi.update('12', { doNotAllowManualEntry: true });
  expect(apiClient.put).toHaveBeenCalledWith('/v1/MainAccount/12/manual-entry', {
    doNotAllowManualEntry: true,
  });
});
