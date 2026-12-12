import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';

/**
 * The inventory journal pages share one list, create dialog and line document; the journal
 * type (D365 InventJournalType) decides which journals a page shows, the default journal name
 * from the inventory parameters and where a journal opens.
 */
export interface InventJournalKind {
  /** D365 InventJournalType: Movement 0, Adjustment (loss/profit) 1, Counting 2, Transfer 3. */
  journalType: number;
  /** Key of the default journal name in the inventory parameters. */
  parameterKey: 'Movement' | 'Adjustment' | 'Counting' | 'Transfer';
  /** Movement lines carry an offset account; the other types post to the inventory posting setup. */
  offsetAccount: boolean;
  /** Transfer lines move stock from the line's site/warehouse to its To site/To warehouse. */
  transfer: boolean;
  /** Translation prefix of the list page, e.g. `inventJournalMovement`. */
  listKey: string;
  title: string;
  newJournalTitle: string;
  storageKey: string;
  listPath: string;
  detailPath: (journalId: string) => string;
}

export const MOVEMENT_JOURNAL_KIND: InventJournalKind = {
  journalType: 0,
  parameterKey: 'Movement',
  offsetAccount: true,
  transfer: false,
  listKey: 'inventJournalMovement',
  title: 'Movement',
  newJournalTitle: 'New movement journal',
  storageKey: 'inventory.journals.movement',
  listPath: INVENTORY_ROUTE_PATHS.MOVEMENT_JOURNALS,
  detailPath: INVENTORY_ROUTE_PATHS.movementJournal,
};

export const COUNTING_JOURNAL_KIND: InventJournalKind = {
  journalType: 2,
  parameterKey: 'Counting',
  offsetAccount: false,
  transfer: false,
  listKey: 'inventJournalCount',
  title: 'Counting',
  newJournalTitle: 'New counting journal',
  storageKey: 'inventory.journals.counting',
  listPath: INVENTORY_ROUTE_PATHS.COUNTING_JOURNALS,
  detailPath: INVENTORY_ROUTE_PATHS.countingJournal,
};

export const ADJUSTMENT_JOURNAL_KIND: InventJournalKind = {
  journalType: 1,
  parameterKey: 'Adjustment',
  offsetAccount: false,
  transfer: false,
  listKey: 'inventJournalAdjustment',
  title: 'Inventory adjustment',
  newJournalTitle: 'New inventory adjustment journal',
  storageKey: 'inventory.journals.adjustment',
  listPath: INVENTORY_ROUTE_PATHS.ADJUSTMENT_JOURNALS,
  detailPath: INVENTORY_ROUTE_PATHS.adjustmentJournal,
};

export const TRANSFER_JOURNAL_KIND: InventJournalKind = {
  journalType: 3,
  parameterKey: 'Transfer',
  offsetAccount: false,
  transfer: true,
  listKey: 'inventJournalTransfer',
  title: 'Transfer',
  newJournalTitle: 'New transfer journal',
  storageKey: 'inventory.journals.transfer',
  listPath: INVENTORY_ROUTE_PATHS.TRANSFER_JOURNALS,
  detailPath: INVENTORY_ROUTE_PATHS.transferJournal,
};
