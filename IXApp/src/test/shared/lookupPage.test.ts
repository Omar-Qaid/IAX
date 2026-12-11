import { describe, it, expect } from 'vitest';
import { filterBySearchText, lookupPageOf } from '@shared/components/lookups/lookupPage';

const records = Array.from({ length: 7 }, (_, index) => ({ id: index + 1 }));

describe('lookupPageOf', () => {
  it('returns the requested slice with the page totals', () => {
    expect(lookupPageOf(records, 2, 3)).toEqual({
      data: [{ id: 4 }, { id: 5 }, { id: 6 }],
      pageNumber: 2,
      totalPages: 3,
      totalRecords: 7,
    });
  });

  it('maps only the rows of the page', () => {
    const seen: number[] = [];
    const page = lookupPageOf(records, 1, 2, (record) => {
      seen.push(record.id);
      return String(record.id);
    });
    expect(page.data).toEqual(['1', '2']);
    expect(seen).toEqual([1, 2]);
  });

  it('reports one page for an empty list rather than zero', () => {
    expect(lookupPageOf([], 1, 10)).toEqual({
      data: [],
      pageNumber: 1,
      totalPages: 1,
      totalRecords: 0,
    });
  });

  it('returns an empty page past the end without failing', () => {
    expect(lookupPageOf(records, 9, 3).data).toEqual([]);
  });
});

describe('filterBySearchText', () => {
  const rows = [
    { code: 'AP', name: 'Accounts payable' },
    { code: 'AR', name: 'Accounts receivable' },
  ];
  const textOf = (row: (typeof rows)[number]) => `${row.code} ${row.name}`;

  it('returns the list unchanged for a blank search', () => {
    expect(filterBySearchText(rows, '   ', textOf)).toBe(rows);
  });

  it('matches case-insensitively on any searchable text', () => {
    expect(filterBySearchText(rows, 'RECEIVABLE', textOf)).toEqual([rows[1]]);
    expect(filterBySearchText(rows, 'ap', textOf)).toEqual([rows[0]]);
  });

  it('returns nothing when no record matches', () => {
    expect(filterBySearchText(rows, 'ledger', textOf)).toEqual([]);
  });
});
