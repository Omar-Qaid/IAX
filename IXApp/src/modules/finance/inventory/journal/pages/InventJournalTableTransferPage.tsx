import React from 'react';
import { InventJournalListPage } from '../components/InventJournalListPage';
import { TRANSFER_JOURNAL_KIND } from '../components/inventJournalKinds';

/** D365 Inventory management > Journal entries > Items > Transfer (InventJournalTable, type Transfer). */
export function InventJournalTableTransferPage(): React.ReactElement {
  return <InventJournalListPage kind={TRANSFER_JOURNAL_KIND} />;
}
