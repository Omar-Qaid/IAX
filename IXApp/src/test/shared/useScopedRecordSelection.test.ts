import { act, renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import { useScopedRecordSelection } from '@shared/hooks/useScopedRecordSelection';

it('uses refreshed records and never exposes a previous company selection', () => {
  const row = { id: '1', name: 'Before' };
  const { result, rerender } = renderHook(
    ({ scope, rows }) => useScopedRecordSelection(scope, rows, (x) => x.id),
    { initialProps: { scope: 'USMF', rows: [row] } }
  );
  act(() => result.current[1](row));
  expect(result.current[0]?.name).toBe('Before');
  rerender({ scope: 'USMF', rows: [{ ...row, name: 'After' }] });
  expect(result.current[0]?.name).toBe('After');
  rerender({ scope: 'DEMF', rows: [{ ...row, name: 'Other company' }] });
  expect(result.current[0]).toBeNull();
  rerender({ scope: 'DEMF', rows: [] });
  expect(result.current[0]).toBeNull();
});
