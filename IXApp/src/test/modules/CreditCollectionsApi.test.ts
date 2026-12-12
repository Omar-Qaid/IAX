import { expect, it, vi } from 'vitest';
import { apiClient } from '@core/api/apiClient';
import { creditCollectionsApi } from '@modules/finance/credit-limit-management/api/creditCollectionsApi';
vi.mock('@core/api/apiClient', () => ({ apiClient: { get: vi.fn() } }));
it('loads actual adjustment records and encodes journal IDs when loading lines', async () => {
  vi.mocked(apiClient.get).mockResolvedValue({
    data: { success: true, data: [{ recId: 42, journalId: 'J/1', creditMaxNew: 12000 }] },
  });
  expect(await creditCollectionsApi.list('adjustments')).toEqual([
    { id: '42', recId: 42, journalId: 'J/1', creditMaxNew: 12000 },
  ]);
  const abort = new AbortController();
  await creditCollectionsApi.lines('J/1', abort.signal);
  expect(apiClient.get).toHaveBeenLastCalledWith(
    '/v1/CreditLimitManagement/adjustments/J%2F1/lines',
    { signal: abort.signal }
  );
});
