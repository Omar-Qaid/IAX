import { describe, expect, it } from 'vitest';
import { todayIsoDate } from '@core/utilities/dateUtils';
import { errorMessage } from '@core/errors/errorMessage';

describe('todayIsoDate', () => {
  it('uses the local calendar date, not the UTC one', () => {
    // 00:30 local time on 5 March: the UTC date can still be 4 March east of UTC.
    expect(todayIsoDate(new Date(2026, 2, 5, 0, 30))).toBe('2026-03-05');
    expect(todayIsoDate(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });
});

describe('errorMessage', () => {
  it('returns the error message, then the fallback, then the value as text', () => {
    expect(errorMessage(new Error('Refused'), 'Generic')).toBe('Refused');
    expect(errorMessage('boom', 'Generic')).toBe('Generic');
    expect(errorMessage('boom')).toBe('boom');
    expect(errorMessage(undefined)).toBe('undefined');
  });
});
