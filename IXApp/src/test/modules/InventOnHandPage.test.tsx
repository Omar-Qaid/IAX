import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { SimpleListPageProps } from '@patterns/simple-list/SimpleListPage';
import { InventOnHandPage } from '@modules/finance/inventory/inquiries/pages/InventOnHandPage';
import type { InventOnHandListRow } from '@modules/finance/inventory/inquiries/api/inventOnHandApi';

let renderedProps: SimpleListPageProps<InventOnHandListRow>;
vi.mock('@patterns/simple-list/SimpleListPage', () => ({
  SimpleListPage: (props: typeof renderedProps) => {
    renderedProps = props;
    return null;
  },
}));
vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({
    data: [],
    isLoading: false,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
  }),
}));
vi.mock('@core/localization/useAppTranslation', () => ({
  useAppTranslation: () => ({
    t: (key: string, fallback?: string) => fallback ?? key,
    currentLanguage: { code: 'en' },
  }),
}));
afterEach(() => {
  cleanup();
  localStorage.clear();
});

const renderPage = () =>
  render(
    <MemoryRouter>
      <InventOnHandPage />
    </MemoryRouter>
  );

it('shows the D365 on-hand quantity columns', () => {
  renderPage();
  const fields = renderedProps.columns.map((column) => column.field);
  expect(fields).toEqual(
    expect.arrayContaining([
      'itemNumber',
      'physicalInventory',
      'physicalReserved',
      'availablePhysical',
      'orderedInTotal',
      'onOrder',
      'orderedReserved',
      'availableForReservation',
      'totalAvailable',
      'inventoryUnit',
    ])
  );
});

it('adds a column for each inventory dimension chosen in Dimensions display', () => {
  localStorage.setItem(
    'inventory.on-hand.dimensions-display',
    JSON.stringify({ dimensions: ['site', 'warehouse'], closedTransactions: false })
  );
  renderPage();
  const fields = renderedProps.columns.map((column) => column.field);
  expect(fields).toContain('site');
  expect(fields).toContain('warehouse');
  expect(fields).not.toContain('batchNumber');
});
