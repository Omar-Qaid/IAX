import type { MasterDetailDocumentSource } from '@patterns/master-detail';
import type { FetchPageFn, LookupOption } from '@shared/components/lookups/types';
import { inventJournalApi } from '../api/inventJournalApi';
import {
  isNewLine,
  MOVEMENT_JOURNAL_TYPE,
  toLineInput,
  toMovementDocument,
  type InventJournalTransMovementDocument,
} from '../details/inventJournalTransMovementModel';

export type InventJournalTransMovementApi =
  MasterDetailDocumentSource<InventJournalTransMovementDocument>;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Movement journal adapter over the inventory journal endpoints. The header is set up when the
 * journal is created; Save sends the line changes: new lines are added, changed lines updated and
 * removed lines deleted, then the journal is read back so amounts come from the server.
 */
export const inventJournalTransMovementApi: InventJournalTransMovementApi = {
  queryKey: ['inventory', 'movement-journal'],
  async list(_company, signal) {
    return (await inventJournalApi.list(signal))
      .filter((journal) => journal.journalType === MOVEMENT_JOURNAL_TYPE)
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
    for (const line of document.lines) {
      if (isNewLine(line)) {
        await inventJournalApi.addLine(document.journalId, toLineInput(line));
        continue;
      }
      const before = original.lines.find((x) => x.recId === line.recId);
      if (before && !same(toLineInput(before), toLineInput(line)))
        await inventJournalApi.updateLine(document.journalId, line.recId, toLineInput(line));
    }
    return toMovementDocument(await inventJournalApi.get(document.journalId));
  },
  validate(document) {
    if (document.posted) throw new Error('A posted journal cannot be changed.');
    document.lines.forEach((line, index) => {
      const at = `Line ${index + 1}`;
      if (!line.itemId) throw new Error(`${at}: select an item number.`);
      // Positive quantity is a receipt, negative an issue; zero moves nothing.
      if (!Number(line.qty)) throw new Error(`${at}: enter a quantity other than zero.`);
      if (!line.inventSiteId || !line.inventLocationId)
        throw new Error(`${at}: select a site and a warehouse.`);
      if (!line.unit) throw new Error(`${at}: select a unit.`);
      if (!line.transDate) throw new Error(`${at}: enter a date.`);
    });
  },
};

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
