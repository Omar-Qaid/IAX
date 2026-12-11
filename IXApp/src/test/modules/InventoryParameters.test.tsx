import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { SetupPageProps } from '@patterns/setup/types';
import { InventParametersPage } from '@modules/finance/inventory/setup/pages/InventParametersPage';
import { inventParametersApi } from '@modules/finance/inventory/setup/api/inventParametersApi';

let renderedProps: SetupPageProps;
// Set by a test to make the parameters query fail.
let parametersFailure: { error: Error; refetch: () => void } | null = null;
vi.mock('@patterns/setup/SetupPage', () => ({
  SetupPage: (props: SetupPageProps) => {
    renderedProps = props;
    return null;
  },
}));
vi.mock('@core/localization/useAppTranslation', () => ({
  useAppTranslation: () => ({ t: (key: string, fallback?: string) => fallback ?? key }),
}));
vi.mock('@core/company/useCompanyStore', () => ({
  useCompanyStore: (selector: (state: { currentCompany: string }) => string) =>
    selector({ currentCompany: 'dat' }),
}));
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ setQueryData: vi.fn() }),
  useQuery: ({ queryKey }: { queryKey: string[] }) => ({
    refetch: vi.fn(),
    isLoading: false,
    error: null,
    data: queryKey.includes('lookups')
      ? {
          units: [],
          sites: [{ id: 'JED', name: 'Jeddah' }],
          warehouses: [{ id: 'MAIN', name: 'Main', siteId: 'JED' }],
          journalNames: [],
        }
      : {
          recId: 1,
          reserveOnOrdered: false,
          multiSiteDefaultInventSiteId: 'JED',
          multiSiteDefaultInventLocationId: 'MAIN',
        },
    ...(parametersFailure && !queryKey.includes('lookups')
      ? { ...parametersFailure, data: undefined }
      : {}),
  }),
}));
// Sites and warehouses come from the sales order's shared source.
vi.mock('@modules/Shared/components/site-warehouse-lookup', () => ({
  useSiteWarehouseOptions: () => ({
    data: {
      sites: [{ id: 'JED', code: 'JED', name: 'Jeddah' }],
      warehouses: [{ id: 'MAIN', code: 'MAIN', name: 'Main', siteId: 'JED' }],
    },
    isLoading: false,
  }),
}));
vi.mock('@modules/finance/inventory/setup/api/inventParametersApi', () => ({
  inventParametersApi: { save: vi.fn() },
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it('blocks ordered reservation and a warehouse outside the selected site before save', async () => {
  render(<InventParametersPage />);
  const reserve = renderedProps.sections
    .flatMap((section) => section.fields)
    .find((field) => field.name === 'reserveOnOrdered');
  expect(reserve?.disabled).toBe(true);
  await expect(
    renderedProps.onSave?.({
      reserveOnOrdered: true,
      multiSiteDefaultInventSiteId: 'JED',
      multiSiteDefaultInventLocationId: 'MAIN',
    })
  ).rejects.toThrow('ordered supply');
  await expect(
    renderedProps.onSave?.({
      reserveOnOrdered: false,
      multiSiteDefaultInventSiteId: 'RUH',
      multiSiteDefaultInventLocationId: 'MAIN',
    })
  ).rejects.toThrow('must belong');
  expect(inventParametersApi.save).not.toHaveBeenCalled();
});

it('shows the load error with a retry that reloads the parameters', () => {
  const refetch = vi.fn();
  parametersFailure = { error: new Error('Parameters are not available.'), refetch };
  try {
    render(<InventParametersPage />);
    expect(screen.getByRole('alert').textContent).toContain('Parameters are not available.');
    fireEvent.click(screen.getByRole('button', { name: 'actions.retry' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  } finally {
    parametersFailure = null;
  }
});
