export const INVENTORY_ROUTE_PATHS = {
  ROOT: '/inventory',
  TRANSACTIONS: '/inventory/transactions',
  ON_HAND: '/inventory/on-hand',
  PRODUCTS: '/inventory/products',
  PRODUCT_DETAILS: '/inventory/products/:productId',
  distinctProductDetails: (productId: string | number) =>
    `/inventory/products/${encodeURIComponent(String(productId))}`,
  RELEASED_PRODUCTS: '/inventory/released-products',
  RELEASED_PRODUCT_DETAILS: '/inventory/released-products/:productId',
  PRODUCT_RELEASE: '/inventory/product-release',
  STORAGE_DIMENSION_GROUPS: '/inventory/storage-dimension-groups',
  TRACKING_DIMENSION_GROUPS: '/inventory/tracking-dimension-groups',
  MODEL_GROUPS: '/inventory/model-groups',
  ITEM_GROUPS: '/inventory/item-groups',
  POSTING: '/inventory/posting',
  releasedProductDetails: (productId: string | number) =>
    `/inventory/released-products/${encodeURIComponent(String(productId))}`,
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
  COUNTING_JOURNALS: '/inventory/InventJournalTableCount',
  COUNTING_JOURNAL_DETAILS: '/inventory/InventJournalTransCount/:journalId',
  countingJournal: (journalId: string) =>
    `/inventory/InventJournalTransCount/${encodeURIComponent(journalId)}`,
  TRANSFER_ORDERS: '/inventory/transfer-orders',
  TRANSFER_ORDER_DETAILS: '/inventory/transfer-orders/:transferId',
  transferOrder: (transferId: string) =>
    `/inventory/transfer-orders/${encodeURIComponent(transferId)}`,
  CLOSING: '/inventory/closing',
  CHARGE_GROUPS: '/inventory/charge-groups',
} as const;
