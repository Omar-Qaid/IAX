import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';

/**
 * The inventory journal pages share one list, create dialog and line document; the journal
 * type (D365 InventJournalType) decides which journals a page shows, the default journal name
 * from the inventory parameters and where a journal opens.
 */
export interface InventJournalKind {
  /** D365 InventJournalType: Movement 0, Counting 2. */
  journalType: number;
  /** Key of the default journal name in the inventory parameters. */
  parameterKey: 'Movement' | 'Counting';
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
  listKey: 'inventJournalCount',
  title: 'Counting',
  newJournalTitle: 'New counting journal',
  storageKey: 'inventory.journals.counting',
  listPath: INVENTORY_ROUTE_PATHS.COUNTING_JOURNALS,
  detailPath: INVENTORY_ROUTE_PATHS.countingJournal,
};
