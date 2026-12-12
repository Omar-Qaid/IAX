import type { MasterDetailDocumentSource } from '@patterns/master-detail';
import type { FetchPageFn, LookupOption } from '@shared/components/lookups/types';
import { inventJournalApi } from '../api/inventJournalApi';
import {
  ADJUSTMENT_JOURNAL_KIND,
  COUNTING_JOURNAL_KIND,
  MOVEMENT_JOURNAL_KIND,
  TRANSFER_JOURNAL_KIND,
  type InventJournalKind,
} from '../components/inventJournalKinds';
import {
  isNewLine,
  toLineInput,
  toMovementDocument,
  type InventJournalTransMovementDocument,
} from '../details/inventJournalTransMovementModel';
import { errorMessage } from '@core/errors/errorMessage';

export type InventJournalTransMovementApi =
  MasterDetailDocumentSource<InventJournalTransMovementDocument>;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Inventory journal adapter over the inventory journal endpoints, for one journal type. The
 * header is set up when the journal is created; Save sends the line changes: new lines are added,
 * changed lines updated and removed lines deleted, then the journal is read back so amounts and
 * on-hand come from the server.
 */
export const createInventJournalDocumentSource = (
  kind: InventJournalKind
): InventJournalTransMovementApi => ({
  queryKey: ['inventory', kind.storageKey],
  async list(_company, signal) {
    return (await inventJournalApi.list(signal))
      .filter((journal) => journal.journalType === kind.journalType)
      .map(toMovementDocument);
  },
  async get(_company, id, signal) {
    return toMovementDocument(await inventJournalApi.get(id, signal));
  },
  async save(_company, document) {
    const original = toMovementDocument(await inventJournalApi.get(document.journalId));
    const kept = new Set(
      document.lines.filter((line) => !isNewLine(line)).map((line) => line.recId)
    );
    for (const line of original.lines)
      if (!kept.has(line.recId)) await inventJournalApi.deleteLine(document.journalId, line.recId);
    for (const [index, line] of document.lines.entries()) {
      // Name the line a refusal belongs to: the journal saves several lines at once.
      try {
        if (isNewLine(line)) {
          await inventJournalApi.addLine(document.journalId, toLineInput(line));
          continue;
        }
        const before = original.lines.find((x) => x.recId === line.recId);
        if (before && !same(toLineInput(before), toLineInput(line)))
          await inventJournalApi.updateLine(document.journalId, line.recId, toLineInput(line));
      } catch (error) {
        throw new Error(`Line ${index + 1}: ${errorMessage(error)}`, { cause: error });
      }
    }
    return toMovementDocument(await inventJournalApi.get(document.journalId));
  },
  validate(document) {
    if (document.posted) throw new Error('A posted journal cannot be changed.');
    if (document.countingFrozen)
      throw new Error('The count is in progress: cancel it before changing lines.');
    const counting = kind.journalType === COUNTING_JOURNAL_KIND.journalType;
    document.lines.forEach((line, index) => {
      const at = `Line ${index + 1}`;
      if (!line.itemId) throw new Error(`${at}: select an item number.`);
      // Movement: positive quantity is a receipt, negative an issue; zero moves nothing.
      // Counting: the counted quantity is entered and the difference is calculated.
      if (!counting && !Number(line.qty))
        throw new Error(`${at}: enter a quantity other than zero.`);
      if (counting && Number(line.counted) < 0)
        throw new Error(`${at}: the counted quantity cannot be negative.`);
      if (!line.inventSiteId || !line.inventLocationId)
        throw new Error(`${at}: select a site and a warehouse.`);
      if (kind.transfer) {
        if (Number(line.qty) <= 0)
          throw new Error(`${at}: the transfer quantity must be positive.`);
        if (!line.toInventSiteId || !line.toInventLocationId)
          throw new Error(`${at}: select a To site and a To warehouse.`);
      }
      if (!line.unit) throw new Error(`${at}: select a unit.`);
      if (!line.transDate) throw new Error(`${at}: enter a date.`);
    });
  },
});

export const inventJournalTransMovementApi =
  createInventJournalDocumentSource(MOVEMENT_JOURNAL_KIND);
export const inventJournalTransCountApi = createInventJournalDocumentSource(COUNTING_JOURNAL_KIND);
export const inventJournalTransAdjustmentApi =
  createInventJournalDocumentSource(ADJUSTMENT_JOURNAL_KIND);
export const inventJournalTransTransferApi =
  createInventJournalDocumentSource(TRANSFER_JOURNAL_KIND);

/** Offset ledger accounts for the line's Offset account lookup. */
export const fetchOffsetAccounts: FetchPageFn<LookupOption> = async ({ search, signal }) => {
  const rows = await inventJournalApi.ledgerDimensions(search, signal);
  return {
    data: rows.map((row) => ({ id: Number(row.code), code: row.description, name: '' })),
    pageNumber: 1,
    totalPages: 1,
    totalRecords: rows.length,
  };
};
