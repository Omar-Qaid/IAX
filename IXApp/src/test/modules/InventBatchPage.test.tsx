import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import type { EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { InventBatchPage } from '@modules/finance/inventory/batches/pages/InventBatchPage';
import type { InventBatchRecord } from '@modules/finance/inventory/batches/api/inventBatchApi';

let renderedConfig: EnterpriseListDetailsConfig<InventBatchRecord>;
vi.mock('@patterns/list-details/ListDetailsPage', () => ({
  ListDetailsPage: ({ config }: { config: typeof renderedConfig }) => {
    renderedConfig = config;
    return null;
  },
}));
vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
vi.mock('@core/localization/useAppTranslation', () => ({
  useAppTranslation: () => ({
    t: (key: string, fallback?: unknown) => (typeof fallback === 'string' ? fallback : key),
  }),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it('saves only the stored batch dates and keeps the D365 batch properties read-only', () => {
  render(<InventBatchPage />);
  const batch = { ...renderedConfig.createRecord(), inventBatchId: 'B-1', itemId: 'ITEM' };
  expect(renderedConfig.validate?.(batch)).toEqual({});
  expect(
    renderedConfig.validate?.({ ...batch, prodDate: '2026-12-10', expDate: '2026-12-01' })
  ).toHaveProperty('expDate');

  const values = renderedConfig.getValues(batch);
  const saved = renderedConfig.setValues(batch, {
    ...values,
    prodDate: '2026-12-01',
    expDate: '2027-01-01',
    pdsVendBatchId: 'IGNORED',
  });
  expect(saved).toEqual({ ...batch, prodDate: '2026-12-01', expDate: '2027-01-01' });

  const sections = Array.isArray(renderedConfig.sections) ? renderedConfig.sections : [];
  const fields = sections.flatMap((section) => section.groups?.flatMap((g) => g.fields) ?? []);
  const editable = fields.filter((field) => !field.disabled).map((field) => field.name);
  expect(editable).toEqual(['prodDate', 'expDate']);
});
