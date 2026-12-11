import type { LookupPage } from './types';

/**
 * Narrows an in-memory list by a lookup's search box. The caller says which
 * text is searchable, because each lookup shows different columns.
 *
 * ```ts
 * filterBySearchText(processes, search, (p) => `${p.code ?? ''} ${p.name ?? ''}`);
 * ```
 */
export function filterBySearchText<T>(
  items: readonly T[],
  search: string,
  textOf: (item: T) => string
): readonly T[] {
  const term = search.trim().toLocaleLowerCase();
  if (!term) return items;
  return items.filter((item) => textOf(item).toLocaleLowerCase().includes(term));
}

/**
 * Builds a `LookupPage` from a list already in memory, for lookups whose records
 * are not paged by a server. The slice is mapped, not the whole list, so a
 * mapper only runs for the rows the page shows.
 *
 * ```ts
 * fetchPage: ({ pageNumber, pageSize, search }) =>
 *   Promise.resolve(
 *     lookupPageOf(filterBySearchText(records, search, textOf), pageNumber, pageSize, toRow)
 *   ),
 * ```
 */
export function lookupPageOf<T, R = T>(
  items: readonly T[],
  pageNumber: number,
  pageSize: number,
  map?: (item: T) => R
): LookupPage<R> {
  const size = Math.max(1, pageSize);
  const start = (Math.max(1, pageNumber) - 1) * size;
  const slice = items.slice(start, start + size);
  return {
    data: map ? slice.map(map) : (slice as unknown as R[]),
    pageNumber,
    totalPages: Math.max(1, Math.ceil(items.length / size)),
    totalRecords: items.length,
  };
}
