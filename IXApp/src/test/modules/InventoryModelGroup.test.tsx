import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { apiClient } from '@core/api/apiClient';
import type { EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { InventModelGroupPage } from '@modules/finance/inventory/item-groups/pages/InventModelGroupPage';
import {
  inventModelGroupApi,
  type InventModelGroupRecord,
} from '@modules/finance/inventory/item-groups/api/inventModelGroupApi';

let renderedConfig: EnterpriseListDetailsConfig<InventModelGroupRecord>;
vi.mock('@patterns/list-details/ListDetailsPage', () => ({
  ListDetailsPage: ({ config }: { config: typeof renderedConfig }) => {
    renderedConfig = config;
    return null;
  },
}));
vi.mock('@core/localization/useAppTranslation', () => ({
  useAppTranslation: () => ({ t: (key: string, fallback?: string) => fallback ?? key }),
}));
vi.mock('@core/api/apiClient', () => ({ apiClient: { delete: vi.fn() } }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it('starts with a valid stocked FIFO model and refuses only unsupported policies', () => {
  render(<InventModelGroupPage />);
  const group = { ...renderedConfig.createRecord(), modelGroupId: 'FIFO', name: 'Basic FIFO' };
  expect([group.inventModel, group.stockedProduct, group.postOnHandFinancial]).toEqual([
    0,
    true,
    true,
  ]);
  expect(renderedConfig.validate?.(group)).toEqual({});
  // Supported by posting: weighted average (date), negative inventory, no financial posting,
  // and the four physical update requirements.
  for (const change of [
    { inventModel: 3 },
    { inventModel: 4 },
    { negativePhysical: true, negativeFinancial: true },
    { postOnHandFinancial: false },
    { mandatoryRegister: true, mandatoryReceive: true, mandatoryPick: true, mandatoryDeduct: true },
  ])
    expect(renderedConfig.validate?.({ ...group, ...change })).toEqual({});
  // Not supported: standard cost model, quarantine, date-controlled reservation.
  for (const change of [{ inventModel: 5 }, { quarantineControl: true }, { reserveByDate: true }])
    expect(renderedConfig.validate?.({ ...group, ...change })).toHaveProperty('inventModel');
  const sections =
    typeof renderedConfig.sections === 'function'
      ? renderedConfig.sections({ record: group, editing: true, onRecordChange: vi.fn() })
      : renderedConfig.sections;
  const fields = sections.flatMap(
    (section) => section.groups?.flatMap((entry) => entry.fields) ?? []
  );
  const field = (name: string) => fields.find((entry) => entry.name === name);
  expect(field('inventModel')?.options?.map((option) => option.label)).toContain(
    'Weighted avg. date'
  );
  for (const name of ['inventModel', 'postOnHandFinancial', 'negativePhysical', 'mandatoryReceive'])
    expect(field(name)?.disabled).toBeFalsy();
  // Out of scope or not implemented: read-only, never hidden.
  for (const name of [
    'stockedProduct',
    'quarantineControl',
    'reserveByDate',
    'itemProdReservation',
  ])
    expect(field(name)?.disabled).toBe(true);
});

it('does not treat a false delete response as successful model group deletion', async () => {
  vi.mocked(apiClient.delete).mockResolvedValue({ data: { success: true, data: false } });
  await expect(inventModelGroupApi.delete({ id: '7' } as InventModelGroupRecord)).rejects.toThrow(
    'could not be deleted'
  );
});
