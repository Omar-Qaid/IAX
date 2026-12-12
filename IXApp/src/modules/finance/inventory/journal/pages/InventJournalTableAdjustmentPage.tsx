import React from 'react';
import { InventJournalListPage } from '../components/InventJournalListPage';
import { ADJUSTMENT_JOURNAL_KIND } from '../components/inventJournalKinds';

/** D365 Inventory management > Journal entries > Items > Inventory adjustment (InventJournalTable, type Loss/profit). */
export function InventJournalTableAdjustmentPage(): React.ReactElement {
  return <InventJournalListPage kind={ADJUSTMENT_JOURNAL_KIND} />;
}
