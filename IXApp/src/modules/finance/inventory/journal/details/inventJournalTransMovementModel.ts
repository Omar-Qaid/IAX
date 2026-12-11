import type { MasterDetailDocumentRecord } from '@patterns/master-detail';
import type {
  InventJournal,
  InventJournalLine,
  InventJournalLineInput,
} from '../api/inventJournalApi';
import { todayIsoDate } from '@core/utilities/dateUtils';

/** One InventJournalTrans line of a movement journal. New lines carry a `new-` id until saved. */
export interface InventJournalTransMovementLine extends InventJournalLine {
  id: string;
}

/** InventJournalTable (movement) with its lines. */
export interface InventJournalTransMovementDocument extends MasterDetailDocumentRecord<InventJournalTransMovementLine> {
  recId: number;
  journalId: string;
  journalNameId: string;
  description: string;
  inventSiteId: string;
  inventLocationId: string;
  posted: boolean;
  numOfLines: number;
  journalType: number;
  /** Counting: on-hand is frozen on the lines; lines can no longer change. */
  countingFrozen: boolean;
  /** Counting: counted quantities are confirmed; the journal can be posted. */
  countingConfirmed: boolean;
}

export const isNewLine = (line: InventJournalTransMovementLine) => line.id.startsWith('new-');

export function toMovementDocument(journal: InventJournal): InventJournalTransMovementDocument {
  return {
    id: journal.journalId,
    // "INV-26-000000018 : Inventory Movement Journal", as D365 titles the journal.
    title: `${journal.journalId} : ${journal.description}`,
    subtitle: [journal.description, journal.journalNameId].filter(Boolean).join('\n'),
    recId: journal.recId,
    journalId: journal.journalId,
    journalNameId: journal.journalNameId,
    description: journal.description,
    inventSiteId: journal.inventSiteId,
    inventLocationId: journal.inventLocationId,
    posted: journal.posted,
    numOfLines: journal.numOfLines,
    journalType: journal.journalType,
    countingFrozen: journal.countingFrozen,
    countingConfirmed: journal.countingConfirmed,
    lines: (journal.lines ?? []).map((line) => ({ ...line, id: String(line.recId) })),
  };
}

/** A new line with the journal's site and warehouse, dated today (D365 defaults from the header). */
export function newMovementLine(
  document: InventJournalTransMovementDocument
): InventJournalTransMovementLine {
  return {
    id: `new-${crypto.randomUUID()}`,
    recId: 0,
    lineNum: document.lines.length + 1,
    transDate: todayIsoDate(),
    itemId: '',
    inventDimId: '',
    toInventDimId: '',
    inventSiteId: document.inventSiteId,
    inventLocationId: document.inventLocationId,
    inventBatchId: '',
    inventSerialId: '',
    wmsLocationId: '',
    toWmsLocationId: '',
    toInventSiteId: '',
    toInventLocationId: '',
    qty: 0,
    unitQty: 0,
    inventOnHand: 0,
    counted: 0,
    unit: '',
    costPrice: 0,
    costAmount: 0,
    ledgerDimension: 0,
  };
}

/** The editable part of a line, as the journal line endpoints accept it. */
export function toLineInput(line: InventJournalTransMovementLine): InventJournalLineInput {
  return {
    transDate: line.transDate.slice(0, 10),
    itemId: line.itemId,
    inventSiteId: line.inventSiteId,
    inventLocationId: line.inventLocationId,
    inventBatchId: line.inventBatchId,
    inventSerialId: line.inventSerialId,
    wmsLocationId: line.wmsLocationId,
    toWmsLocationId: line.toWmsLocationId,
    toInventSiteId: line.toInventSiteId,
    toInventLocationId: line.toInventLocationId,
    qty: Number(line.qty) || 0,
    // The unit quantity follows the inventory quantity unless the line carries its own.
    unitQty: Number(line.unitQty) || Number(line.qty) || 0,
    counted: Number(line.counted) || 0,
    unit: line.unit,
    costPrice: Number(line.costPrice) || 0,
    ledgerDimension: Number(line.ledgerDimension) || 0,
  };
}
