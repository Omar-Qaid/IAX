export const INVENTORY_ROUTE_PATHS = {
  ROOT: '/inventory',
  TRANSACTIONS: '/inventory/transactions',
  ON_HAND: '/inventory/on-hand',
  MODEL_GROUPS: '/inventory/model-groups',
  ITEM_GROUPS: '/inventory/item-groups',
  POSTING: '/inventory/posting',
  SITES: '/inventory/sites',
  WAREHOUSES: '/inventory/warehouses',
  INVENTORY_LOCATIONS: '/inventory/locations',
  UNITS_OF_MEASURE: '/inventory/units-of-measure',
  PARAMETERS: '/inventory/parameters',
  JOURNAL_NAMES: '/inventory/journal-names',
  MOVEMENT_JOURNALS: '/inventory/InventJournalTableMovement',
  MOVEMENT_JOURNAL_DETAILS: '/inventory/InventJournalTransMovement/:journalId',
  movementJournal: (journalId: string) =>
    `/inventory/InventJournalTransMovement/${encodeURIComponent(journalId)}`,
  ADJUSTMENT_JOURNALS: '/inventory/InventJournalTableLossProfit',
  ADJUSTMENT_JOURNAL_DETAILS: '/inventory/InventJournalTransLossProfit/:journalId',
  adjustmentJournal: (journalId: string) =>
    `/inventory/InventJournalTransLossProfit/${encodeURIComponent(journalId)}`,
  TRANSFER_JOURNALS: '/inventory/InventJournalTableTransfer',
  TRANSFER_JOURNAL_DETAILS: '/inventory/InventJournalTransTransfer/:journalId',
  transferJournal: (journalId: string) =>
    `/inventory/InventJournalTransTransfer/${encodeURIComponent(journalId)}`,
  COUNTING_JOURNALS: '/inventory/InventJournalTableCount',
  COUNTING_JOURNAL_DETAILS: '/inventory/InventJournalTransCount/:journalId',
  countingJournal: (journalId: string) =>
    `/inventory/InventJournalTransCount/${encodeURIComponent(journalId)}`,
  TRANSFER_ORDERS: '/inventory/transfer-orders',
  TRANSFER_ORDER_DETAILS: '/inventory/transfer-orders/:transferId',
  transferOrder: (transferId: string) =>
    `/inventory/transfer-orders/${encodeURIComponent(transferId)}`,
  BATCHES: '/inventory/InventBatch',
  CLOSING: '/inventory/closing',
  CHARGE_GROUPS: '/inventory/charge-groups',
} as const;
