import { useState } from 'react';

/** Keep selection tied to the current company/filter and resolve the latest record after refresh. */
export function useScopedRecordSelection<T>(
  scope: string,
  rows: readonly T[],
  getId: (row: T) => string
): [T | null, (row: T | null) => void] {
  const [selection, setSelection] = useState<{ scope: string; id: string } | null>(null);
  const selected =
    selection?.scope === scope ? (rows.find((row) => getId(row) === selection.id) ?? null) : null;
  return [selected, (row) => setSelection(row ? { scope, id: getId(row) } : null)];
}
