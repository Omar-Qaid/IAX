import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { InventJournalCountingCreateDialog } from '@modules/finance/inventory/journal/components/InventJournalCountingCreateDialog';

const state = vi.hoisted(() => ({
  queries: [] as Array<Record<string, unknown>>,
  site: {} as Record<string, unknown>,
}));
vi.mock('@tanstack/react-query', () => ({ useQuery: () => state.queries.shift() }));
vi.mock('@core/localization/useAppTranslation', () => ({
  useAppTranslation: () => ({ t: (_key: string, fallback?: string) => fallback ?? _key }),
}));
vi.mock('@core/company/useCompanyStore', () => ({ useCompanyStore: () => 'dat' }));
vi.mock('@modules/Shared/components/site-warehouse-lookup', () => ({
  useSiteWarehouseOptions: () => state.site,
}));
vi.mock('@patterns/drawer-fast-tabs', () => ({
  FastTabsDrawer: (props: {
    loading: boolean;
    loadError: string | null;
    onLoadRetry: () => void;
  }) => (
    <div>
      {props.loading && <span>Loading lookups</span>}
      {props.loadError && (
        <div role="alert">
          {props.loadError}
          <button onClick={props.onLoadRetry}>Retry</button>
        </div>
      )}
      {!props.loading && !props.loadError && <span>Ready</span>}
    </div>
  ),
}));

const result = (extra: Record<string, unknown> = {}) => ({
  data: undefined,
  error: null,
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
  ...extra,
});

describe('inventory journal lookup states', () => {
  beforeEach(() => {
    state.queries = [];
    state.site = result();
  });

  it('shows loading and then a ready state when lookup lists are empty', () => {
    state.queries = [result({ isLoading: true }), result(), result()];
    const view = render(
      <InventJournalCountingCreateDialog open onClose={() => {}} onCreated={() => {}} />
    );
    expect(screen.getByText('Loading lookups')).toBeInTheDocument();
    state.queries = [result({ data: [] }), result(), result()];
    view.rerender(
      <InventJournalCountingCreateDialog open onClose={() => {}} onCreated={() => {}} />
    );
    expect(screen.getByText('Ready')).toBeInTheDocument();
  });

  it('reports and retries a failed worker lookup', () => {
    const retry = vi.fn();
    state.queries = [
      result({ error: new Error('Workers unavailable'), isError: true, refetch: retry }),
      result(),
      result(),
    ];
    render(<InventJournalCountingCreateDialog open onClose={() => {}} onCreated={() => {}} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Workers unavailable');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it('reports and retries a failed site lookup', () => {
    const retry = vi.fn();
    state.queries = [result(), result(), result()];
    state.site = result({ error: new Error('Sites unavailable'), isError: true, refetch: retry });
    render(<InventJournalCountingCreateDialog open onClose={() => {}} onCreated={() => {}} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Sites unavailable');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalledOnce();
  });
});
