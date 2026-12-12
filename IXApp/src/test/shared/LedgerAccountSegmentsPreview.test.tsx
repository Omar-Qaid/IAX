import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { LedgerAccountSegmentsPreview } from '@shared/components/record-preview';
import { RECORD_PREVIEW_OPEN_DELAY_MS } from '@shared/components/record-preview/constants';

vi.mock('@core/localization/useAppTranslation', () => ({
  useAppTranslation: () => ({ t: (_key: string, fallback?: string) => fallback ?? _key }),
}));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('shows the segments of a ledger account on hover', () => {
  vi.useFakeTimers();
  render(
    <LedgerAccountSegmentsPreview
      segments={[{ segment: 'MainAccount', value: '42000204', name: 'Difference in Exchange' }]}
    >
      <span>42000204</span>
    </LedgerAccountSegmentsPreview>
  );
  fireEvent.mouseEnter(screen.getByText('42000204').parentElement!);
  act(() => vi.advanceTimersByTime(RECORD_PREVIEW_OPEN_DELAY_MS + 10));
  expect(screen.getByText('Segment')).toBeTruthy();
  expect(screen.getByText('MainAccount')).toBeTruthy();
  expect(screen.getByText('Difference in Exchange')).toBeTruthy();
});

it('renders the value alone when there is no segment value', () => {
  render(
    <LedgerAccountSegmentsPreview segments={[{ segment: 'MainAccount', value: '' }]}>
      <span>empty</span>
    </LedgerAccountSegmentsPreview>
  );
  expect(screen.getByText('empty').parentElement?.tagName).not.toBe('SPAN');
});
