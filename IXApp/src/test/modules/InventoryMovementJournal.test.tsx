import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import type { EnterpriseListConfig } from '@patterns/simple-list/SimpleListPage';
import {
  inventJournalApi,
  type InventJournal,
  type InventJournalLine,
} from '@modules/finance/inventory/journal/api/inventJournalApi';
import { inventJournalTransMovementApi } from '@modules/finance/inventory/journal/api/inventJournalTransMovementApi';
import {
  newMovementLine,
  toMovementDocument,
} from '@modules/finance/inventory/journal/details/inventJournalTransMovementModel';
import { InventJournalTableMovementPage } from '@modules/finance/inventory/journal/pages/InventJournalTableMovementPage';

// The simple-list pattern is replaced by a probe: the test drives the page's own configuration.
type Row = { id: string; journalId: string; posted: boolean; numOfLines: number };
let listConfig: EnterpriseListConfig<Row>;
let listRows: Row[];
let dialogs: React.ReactNode;
/** The create dialog's open state among the page's dialogs. */
const createDialogOpen = () =>
  React.Children.toArray(
    React.isValidElement<{ children?: React.ReactNode }>(dialogs) ? dialogs.props.children : null
  )
    .filter(React.isValidElement)
    .map((x) => (x.props as { open?: boolean }).open)
    .find((open) => open !== undefined);
vi.mock('@patterns/simple-list/SimpleListPage', () => ({
  SimpleListPage: (props: {
    enterpriseConfig: EnterpriseListConfig<Row>;
    dataSource: { rows: Row[] };
    dialogs?: React.ReactNode;
  }) => {
    listConfig = props.enterpriseConfig;
    listRows = props.dataSource.rows;
    dialogs = props.dialogs;
    return null;
  },
}));
const navigate = vi.fn();
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));
const invalidateQueries = vi.fn();
let journals: InventJournal[] = [];
vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ data: journals, isLoading: false, error: null, refetch: vi.fn() }),
  useQueryClient: () => ({ invalidateQueries }),
}));
vi.mock('@core/localization/useAppTranslation', () => ({
  useAppTranslation: () => ({
    t: (key: string, fallback?: string | object) => (typeof fallback === 'string' ? fallback : key),
  }),
}));
vi.mock('@core/company/useCompanyStore', () => ({
  useCompanyStore: (pick: (state: { currentCompany: string }) => unknown) =>
    pick({ currentCompany: 'HBMC' }),
}));
const notifySuccess = vi.fn();
const notifyError = vi.fn();
vi.mock('@shared/hooks/useNotifications', () => ({
  useNotifications: () => ({ notifySuccess, notifyError }),
}));
vi.mock('@modules/finance/inventory/journal/api/inventJournalApi', () => ({
  inventJournalApi: {
    list: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    addLine: vi.fn(),
    updateLine: vi.fn(),
    deleteLine: vi.fn(),
    delete: vi.fn(),
    post: vi.fn(),
    lookups: vi.fn(),
    ledgerDimensions: vi.fn(),
  },
}));

const line = (recId: number, qty: number): InventJournalLine => ({
  recId,
  lineNum: recId,
  transDate: '2026-02-16',
  itemId: 'PM-SH2000CR',
  inventDimId: 'D1',
  toInventDimId: '',
  inventSiteId: 'RIY',
  inventLocationId: 'RIY',
  inventBatchId: '',
  inventSerialId: '',
  wmsLocationId: 'RYD-01',
  toWmsLocationId: '',
  toInventSiteId: '',
  toInventLocationId: '',
  qty,
  unitQty: qty,
  inventOnHand: 0,
  counted: 0,
  unit: 'Pcs',
  costPrice: 11.53,
  costAmount: 11.53 * qty,
  ledgerDimension: 77,
});
const journal = (journalId: string, overrides: Partial<InventJournal> = {}): InventJournal => ({
  recId: 1,
  journalId,
  journalNameId: 'INV_MOV',
  description: 'Inventory Movement Journal',
  journalType: 0,
  numOfLines: 2,
  posted: false,
  countingFrozen: false,
  countingConfirmed: false,
  inventSiteId: 'RIY',
  inventLocationId: 'RIY',
  lines: [line(11, 1), line(12, 1)],
  ...overrides,
});

beforeEach(() => {
  journals = [
    journal('INV-26-000000018'),
    journal('INV-26-000000020', { posted: true }),
    journal('ADJ-1', { journalType: 1 }),
  ];
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('Movement journal list (InventJournalTableMovement)', () => {
  it('lists only movement journals', () => {
    render(<InventJournalTableMovementPage />);
    expect(listRows.map((row) => row.journalId)).toEqual(['INV-26-000000018', 'INV-26-000000020']);
  });

  it('Edit opens the journal lines page', () => {
    render(<InventJournalTableMovementPage />);
    listConfig.crud?.onEdit?.(listRows[0]!);
    expect(navigate).toHaveBeenCalledWith('/inventory/InventJournalTransMovement/INV-26-000000018');
  });

  it('New opens the create dialog', () => {
    render(<InventJournalTableMovementPage />);
    expect(createDialogOpen()).toBe(false);
    act(() => listConfig.crud?.onNew?.());
    // The page re-renders with the dialog open.
    expect(createDialogOpen()).toBe(true);
  });

  it('Delete is refused for posted journals and deletes the unposted ones', async () => {
    render(<InventJournalTableMovementPage />);
    expect(listConfig.crud?.canDelete?.([listRows[1]!])).toBe(false);
    expect(listConfig.crud?.canDelete?.([listRows[0]!])).toBe(true);
    vi.mocked(inventJournalApi.delete).mockResolvedValue();
    listConfig.crud?.onDelete?.([listRows[0]!]);
    await vi.waitFor(() => expect(notifySuccess).toHaveBeenCalled());
    expect(inventJournalApi.delete).toHaveBeenCalledWith('INV-26-000000018');
    expect(invalidateQueries).toHaveBeenCalled();
  });

  it('Post posts the selected unposted journal and is disabled for posted ones', async () => {
    render(<InventJournalTableMovementPage />);
    const post = (row: Row) => listConfig.getCommands!(row).find((x) => x.id === 'post')!;
    expect(post(listRows[1]!).disabled).toBe(true);
    expect(post(listRows[0]!).disabled).toBe(false);
    vi.mocked(inventJournalApi.post).mockResolvedValue({
      journalId: 'INV-26-000000018',
      posted: true,
      inventoryTransactionsCreated: 2,
      ledgerEntriesCreated: 2,
      vouchers: ['VOU-1'],
    });
    post(listRows[0]!).onClick?.();
    await vi.waitFor(() => expect(notifySuccess).toHaveBeenCalled());
    expect(inventJournalApi.post).toHaveBeenCalledWith('INV-26-000000018');
  });

  it('reports a failed post instead of a success', async () => {
    render(<InventJournalTableMovementPage />);
    vi.mocked(inventJournalApi.post).mockRejectedValue(new Error('No offset account.'));
    listConfig.getCommands!(listRows[0]!).find((x) => x.id === 'post')!.onClick?.();
    await vi.waitFor(() => expect(notifyError).toHaveBeenCalledWith('No offset account.'));
    expect(notifySuccess).not.toHaveBeenCalled();
  });
});

describe('Movement journal lines (InventJournalTransMovement) save', () => {
  it('adds new lines, updates changed lines and deletes removed lines', async () => {
    const stored = journal('INV-26-000000018');
    vi.mocked(inventJournalApi.get).mockResolvedValue(stored);
    const document = toMovementDocument(stored);
    const added = { ...newMovementLine(document), itemId: 'HOS14', qty: 1, unit: 'Pcs' };
    const edited = { ...document.lines[0]!, qty: 5 };
    // Line 12 is removed, line 11 is changed, one line is new.
    await inventJournalTransMovementApi.save('HBMC', { ...document, lines: [edited, added] });
    expect(inventJournalApi.deleteLine).toHaveBeenCalledWith('INV-26-000000018', 12);
    expect(inventJournalApi.updateLine).toHaveBeenCalledWith(
      'INV-26-000000018',
      11,
      expect.objectContaining({ qty: 5 })
    );
    expect(inventJournalApi.addLine).toHaveBeenCalledWith(
      'INV-26-000000018',
      expect.objectContaining({ itemId: 'HOS14', qty: 1, inventSiteId: 'RIY' })
    );
  });

  it('sends nothing for unchanged lines', async () => {
    const stored = journal('INV-26-000000018');
    vi.mocked(inventJournalApi.get).mockResolvedValue(stored);
    await inventJournalTransMovementApi.save('HBMC', toMovementDocument(stored));
    expect(inventJournalApi.updateLine).not.toHaveBeenCalled();
    expect(inventJournalApi.addLine).not.toHaveBeenCalled();
    expect(inventJournalApi.deleteLine).not.toHaveBeenCalled();
  });

  it('validates lines before saving', () => {
    const document = toMovementDocument(journal('INV-26-000000018'));
    const blank = newMovementLine(document);
    expect(() => inventJournalTransMovementApi.validate({ ...document, lines: [blank] })).toThrow(
      'select an item number'
    );
    expect(() =>
      inventJournalTransMovementApi.validate({ ...document, lines: [{ ...blank, itemId: 'X' }] })
    ).toThrow('quantity other than zero');
    expect(() =>
      inventJournalTransMovementApi.validate({
        ...document,
        lines: [{ ...blank, itemId: 'X', qty: 1 }],
      })
    ).toThrow('select a unit');
    expect(() =>
      inventJournalTransMovementApi.validate({ ...document, posted: true, lines: [] })
    ).toThrow('posted');
    expect(() => inventJournalTransMovementApi.validate(document)).not.toThrow();
  });

  it('new lines take the journal site and warehouse', () => {
    const document = toMovementDocument(journal('INV-26-000000018'));
    const added = newMovementLine(document);
    expect(added).toMatchObject({ inventSiteId: 'RIY', inventLocationId: 'RIY', lineNum: 3 });
    expect(added.id.startsWith('new-')).toBe(true);
  });

  it('lists only movement journals in the records pane', async () => {
    vi.mocked(inventJournalApi.list).mockResolvedValue(journals);
    const records = await inventJournalTransMovementApi.list('HBMC', new AbortController().signal);
    expect(records.map((x) => x.id)).toEqual(['INV-26-000000018', 'INV-26-000000020']);
    expect(records[0]!.title).toBe('INV-26-000000018 : Inventory Movement Journal');
  });
});
