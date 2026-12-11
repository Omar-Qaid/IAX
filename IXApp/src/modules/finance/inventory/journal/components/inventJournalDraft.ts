import type { InventJournal, InventJournalLineInput } from '../api/inventJournalApi';
import { todayIsoDate } from '@core/utilities/dateUtils';

export function createJournalLineDraft(journal?: InventJournal): InventJournalLineInput {
  return {
    transDate: todayIsoDate(),
    itemId: '',
    inventSiteId: journal?.inventSiteId ?? '',
    inventLocationId: journal?.inventLocationId ?? '',
    inventBatchId: '',
    inventSerialId: '',
    wmsLocationId: '',
    toInventSiteId: '',
    toInventLocationId: '',
    toWmsLocationId: '',
    qty: 0,
    unitQty: 1,
    counted: 0,
    unit: '',
    costPrice: 0,
    ledgerDimension: 0,
  };
}

export function canPostJournal(journal: InventJournal): boolean {
  return !journal.posted && (journal.journalType !== 2 || journal.countingConfirmed === true);
}
