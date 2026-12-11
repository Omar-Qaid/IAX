import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiClient } from '@core/api/apiClient';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { MainAccountCategoryPage } from '@modules/finance/general-ledger/main-account-category/pages/MainAccountCategoryPage';
import { LinkMainAccountsDrawer } from '@modules/finance/general-ledger/main-account-category/components/LinkMainAccountsDrawer';
import {
  mainAccountCategoryApi,
  type MainAccountCategoryRecord,
} from '@modules/finance/general-ledger/main-account-category/api/mainAccountCategoryApi';

let renderedConfig: any;
vi.mock('@patterns/simple-list/SimpleListPage', () => ({
  SimpleListPage: (props: any) => {
    renderedConfig = props;
    return null;
  },
}));
vi.mock('@core/auth/useAuth', () => ({ useAuth: () => ({ hasPermission: () => true }) }));
vi.mock('@core/localization/useAppTranslation', () => ({
  useAppTranslation: () => ({
    t: (key: string, fallback?: string | Record<string, string>) => {
      if (typeof fallback === 'string') return fallback;
      if (!fallback?.defaultValue) return key;
      return fallback.defaultValue.replace(
        /\{\{(\w+)\}\}/g,
        (_, name: string) => fallback[name] ?? ''
      );
    },
    i18n: { language: 'en' },
  }),
}));
vi.mock('@core/api/apiClient', () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

const category: MainAccountCategoryRecord = {
  id: '7',
  recId: 7,
  accountCategory: 'CASH',
  description: 'Cash and bank',
  accountCategoryRef: 1001,
  accountCategoryDisplayOrder: 1001,
  accountType: 1,
  closed: false,
};

beforeEach(() => useCompanyStore.setState({ currentCompany: 'hbmc' }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('Main account categories page', () => {
  const show = () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { success: true, data: [] } });
    return render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <MainAccountCategoryPage />
      </QueryClientProvider>
    );
  };
  it('validates required fields before persistence and uses the reference grid columns', async () => {
    show();
    const draft = renderedConfig.dataGridProps.onNewRow();
    await expect(renderedConfig.dataGridProps.onRowSave(draft, true)).rejects.toThrow(
      'Main account category is required.'
    );
    await expect(
      renderedConfig.dataGridProps.onRowSave({ ...draft, accountCategory: 'CASH' }, true)
    ).rejects.toThrow('Description is required.');
    await expect(
      renderedConfig.dataGridProps.onRowSave({ ...category, accountCategory: 'X'.repeat(21) }, true)
    ).rejects.toThrow('At most 20 characters.');
    expect(apiClient.post).not.toHaveBeenCalled();
    expect(renderedConfig.columns.map((column: any) => column.field)).toEqual([
      'accountCategoryDisplayOrder',
      'accountCategory',
      'description',
      'accountType',
      'closed',
    ]);
    expect(
      renderedConfig.columns.find((column: any) => column.field === 'accountType').valueOptions
    ).toHaveLength(5);
  });

  it('disables Link main accounts for a closed or unsaved category', () => {
    show();
    const commands = (record: MainAccountCategoryRecord | null) =>
      renderedConfig.enterpriseConfig.getCommands(record);
    const link = (record: MainAccountCategoryRecord | null) =>
      commands(record).find((command: any) => command.id === 'link-main-accounts');
    expect(link(category)?.disabled).toBe(false);
    expect(link({ ...category, closed: true })?.disabled).toBe(true);
    expect(link({ ...category, recId: 0 })?.disabled).toBe(true);
    expect(link(null)?.disabled).toBe(true);
  });
  it('does not close a category when checking linked accounts fails', async () => {
    show();
    vi.mocked(apiClient.get).mockRejectedValue(new Error('Linked accounts unavailable'));
    await expect(
      renderedConfig.dataGridProps.onRowSave({ ...category, closed: true }, false)
    ).rejects.toThrow('Linked accounts unavailable');
    expect(apiClient.put).not.toHaveBeenCalled();
  });
});

describe('Main account category API', () => {
  it('sends Closed as the NoYes enum and reads it back as a flag', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({
      data: { success: true, data: { ...category, closed: 1 } },
    });
    const saved = await mainAccountCategoryApi.create({
      ...category,
      accountCategory: ' CASH ',
      closed: true,
    });
    expect(apiClient.post).toHaveBeenCalledWith(
      '/v1/MainAccountCategory',
      expect.objectContaining({ accountCategory: 'CASH', closed: 1, accountType: 1 })
    );
    expect(saved).toMatchObject({ id: '7', closed: true });
  });
});

describe('Link main accounts', () => {
  const wrap = (ui: React.ReactElement) =>
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        {ui}
      </QueryClientProvider>
    );

  it('links exactly the checked main accounts', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        success: true,
        data: [
          {
            recId: 1,
            mainAccountId: '110100',
            name: 'Cash',
            type: 1,
            accountCategoryRef: 1001,
            accountCategory: 'CASH',
            linked: true,
          },
          {
            recId: 2,
            mainAccountId: '110200',
            name: 'Bank',
            type: 1,
            accountCategoryRef: 0,
            accountCategory: null,
            linked: false,
          },
        ],
      },
    });
    vi.mocked(apiClient.put).mockResolvedValue({ data: { success: true, data: [] } });
    const onClose = vi.fn();
    wrap(<LinkMainAccountsDrawer open category={category} canEdit onClose={onClose} />);

    expect(await screen.findByText('Link main accounts - account category: CASH')).toBeTruthy();
    const ok = screen.getByRole('button', { name: 'OK' }) as HTMLButtonElement;
    expect(ok.disabled).toBe(true);
    fireEvent.click(await screen.findByLabelText('Linked 110200'));
    fireEvent.click(screen.getByLabelText('Linked 110100'));
    expect(ok.disabled).toBe(false);
    fireEvent.click(ok);
    await waitFor(() =>
      expect(apiClient.put).toHaveBeenCalledWith('/v1/MainAccountCategory/7/main-accounts', {
        mainAccountRecIds: [2],
      })
    );
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('keeps a closed category read-only', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { success: true, data: [] } });
    wrap(
      <LinkMainAccountsDrawer
        open
        category={{ ...category, closed: true }}
        canEdit
        onClose={vi.fn()}
      />
    );
    expect(
      await screen.findByText('This category is closed. Main accounts cannot be linked to it.')
    ).toBeTruthy();
    expect((screen.getByRole('button', { name: 'OK' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
