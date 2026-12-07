import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiClient } from '@core/api/apiClient';
import { ReverseVoucherFlyout } from '@modules/finance/general-ledger/voucher/components/ReverseVoucherFlyout';

vi.mock('@core/localization/useAppTranslation', () => ({
  useAppTranslation: () => ({
    t: (key: string, fallback?: string | Record<string, unknown>) => {
      if (typeof fallback === 'string') return fallback;
      const template = String(fallback?.defaultValue ?? key);
      return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
        String(fallback?.[name] ?? '')
      );
    },
  }),
}));
vi.mock('@core/api/apiClient', () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

const voucher = { voucher: 'GJ-0001', transDate: '2026-02-19T00:00:00' };

const renderFlyout = (onReversed = vi.fn()) => {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ReverseVoucherFlyout voucher={voucher} canReverse onReversed={onReversed} />
    </QueryClientProvider>
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'ledgerTransVoucher.actions.reverseTransactions' })
  );
  return onReversed;
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('Reverse transactions flyout', () => {
  it('reports the lines and reverses on the voucher date when existing dates are used', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: { success: true, data: { vouchers: 1, lines: 7, journalNum: 'J1', error: null } },
    });
    vi.mocked(apiClient.post).mockResolvedValue({ data: { journalNum: 'J9' } });
    const onReversed = renderFlyout();

    expect(
      await screen.findByText('1 vouchers containing a total of 7 lines could be reversed:')
    ).toBeTruthy();
    expect(apiClient.get).toHaveBeenCalledWith('/v1/LedgerJournalTable/vouchers/reversal-preview', {
      params: { voucher: 'GJ-0001', transDate: '2026-02-19' },
      signal: expect.anything(),
    });
    fireEvent.click(screen.getByRole('switch', { name: 'Use existing dates for reversal' }));
    fireEvent.change(screen.getByLabelText('Reason comment'), {
      target: { value: ' Wrong account ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reverse' }));

    await waitFor(() => expect(onReversed).toHaveBeenCalledWith('J9'));
    expect(apiClient.post).toHaveBeenCalledWith('/v1/LedgerJournalTable/vouchers/reverse', {
      voucher: 'GJ-0001',
      transDate: '2026-02-19',
      useExistingDate: true,
      reversalDate: null,
      reasonComment: 'Wrong account',
    });
  });

  it('explains a voucher that cannot be reversed here and keeps Reverse disabled', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        success: true,
        data: {
          vouchers: 0,
          lines: 7,
          journalNum: '',
          error: "Voucher 'GJ-0001' was not posted from a general journal.",
        },
      },
    });
    renderFlyout();
    expect(
      await screen.findByText("Voucher 'GJ-0001' was not posted from a general journal.")
    ).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Reverse' }) as HTMLButtonElement).disabled).toBe(
      true
    );
  });
});
