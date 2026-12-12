import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';
import { ReverseVoucherFlyout } from '@modules/finance/general-ledger/voucher/components/ReverseVoucherFlyout';
import { useCompanyStore } from '@core/company/useCompanyStore';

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
  it('does not submit cached eligibility while the latest preview is pending or fails', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const company = useCompanyStore.getState().currentCompany;
    client.setQueryData(['voucher-reversal-preview', company, voucher.voucher, voucher.transDate], {
      vouchers: 1,
      lines: 2,
      journalNum: 'J1',
      error: null,
    });
    let rejectPreview!: (reason: Error) => void;
    vi.mocked(apiClient.get).mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectPreview = reject;
        })
    );
    render(
      <QueryClientProvider client={client}>
        <ReverseVoucherFlyout voucher={voucher} canReverse onReversed={vi.fn()} />
      </QueryClientProvider>
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'ledgerTransVoucher.actions.reverseTransactions' })
    );
    expect(screen.getByRole('button', { name: 'Reverse' })).toBeDisabled();
    await act(async () => rejectPreview(new Error('Preview unavailable')));
    expect(await screen.findByText('Preview unavailable')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reverse' })).toBeDisabled();
    expect(apiClient.post).not.toHaveBeenCalled();
    client.clear();
  });

  it('requires a date and locks input while a reversal request is pending', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: { success: true, data: { vouchers: 1, lines: 2, journalNum: 'J1', error: null } },
    });
    let finish!: (value: { data: ApiResponse<{ journalNum: string }> }) => void;
    vi.mocked(apiClient.post).mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        })
    );
    const done = renderFlyout();
    await screen.findByText('1 vouchers containing a total of 2 lines could be reversed:');
    fireEvent.change(screen.getByLabelText('Reversal date'), { target: { value: '' } });
    expect(screen.getByRole('button', { name: 'Reverse' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Reversal date'), { target: { value: '2026-12-07' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reverse' }));
    expect(screen.getByLabelText('Reason comment')).toBeDisabled();
    expect(screen.getByLabelText('Reversal date')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Reverse' })).toBeDisabled();
    expect(apiClient.post).toHaveBeenCalledTimes(1);
    await act(async () => finish({ data: { success: true, message: 'Success', data: { journalNum: 'R1' } } }));
    await waitFor(() => expect(done).toHaveBeenCalledWith('R1'));
  });
  it('reports the lines and reverses on the voucher date when existing dates are used', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: { success: true, data: { vouchers: 1, lines: 7, journalNum: 'J1', error: null } },
    });
    vi.mocked(apiClient.post).mockResolvedValue({
      data: { success: true, data: { journalNum: 'J9' } },
    });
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
