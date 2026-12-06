import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiClient } from '@core/api/apiClient';
import { useCompanyStore } from '@core/company/useCompanyStore';
import type { EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { MainAccountCategoryPage } from '@modules/finance/general-ledger/main-account-category/pages/MainAccountCategoryPage';
import { LinkMainAccountsDrawer } from '@modules/finance/general-ledger/main-account-category/components/LinkMainAccountsDrawer';
import {
  mainAccountCategoryApi,
  type MainAccountCategoryRecord,
} from '@modules/finance/general-ledger/main-account-category/api/mainAccountCategoryApi';

let renderedConfig: EnterpriseListDetailsConfig<MainAccountCategoryRecord>;
vi.mock('@patterns/list-details/ListDetailsPage', () => ({
  ListDetailsPage: ({ config }: { config: typeof renderedConfig }) => {
    renderedConfig = config;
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
  it('requires a category name and description, and shows the reference ID read-only', () => {
    render(<MainAccountCategoryPage />);
    const draft = renderedConfig.createRecord();
    expect(renderedConfig.validate?.(draft)).toEqual(
      expect.objectContaining({
        accountCategory: expect.any(String),
        description: expect.any(String),
      })
    );
    expect(
      renderedConfig.validate?.({ ...draft, accountCategory: 'CASH', description: 'Cash' })
    ).toEqual({});
    expect(
      renderedConfig.validate?.({ ...draft, accountCategory: 'X'.repeat(21), description: 'Cash' })
    ).toHaveProperty('accountCategory');
    expect(renderedConfig.getValues(category)).toMatchObject({
      accountCategoryRef: '1001',
      accountType: '1',
      closed: false,
    });
    const sections =
      typeof renderedConfig.sections === 'function'
        ? renderedConfig.sections({ record: category, editing: true, onRecordChange: vi.fn() })
        : renderedConfig.sections;
    const fields = sections.flatMap(
      (section) => section.groups?.flatMap((group) => group.fields) ?? []
    );
    expect(fields.find((field) => field.name === 'accountCategoryRef')?.disabled).toBe(true);
    expect(fields.find((field) => field.name === 'accountType')?.options).toHaveLength(5);
  });

  it('disables Link main accounts for a closed or unsaved category', () => {
    render(<MainAccountCategoryPage />);
    const commands = (record: MainAccountCategoryRecord | null) =>
      typeof renderedConfig.commands === 'function'
        ? renderedConfig.commands(record)
        : (renderedConfig.commands ?? []);
    const link = (record: MainAccountCategoryRecord | null) =>
      commands(record).find((command) => command.id === 'link-main-accounts');
    expect(link(category)?.disabled).toBe(false);
    expect(link({ ...category, closed: true })?.disabled).toBe(true);
    expect(link({ ...category, recId: 0 })?.disabled).toBe(true);
    expect(link(null)?.disabled).toBe(true);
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
