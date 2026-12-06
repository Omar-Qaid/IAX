import React from 'react';
import { InventJournalListPage } from '../components/InventJournalListPage';
import { MOVEMENT_JOURNAL_KIND } from '../components/inventJournalKinds';

/** D365 Inventory management > Journal entries > Items > Movement (InventJournalTable, type Movement). */
export function InventJournalTableMovementPage(): React.ReactElement {
  return <InventJournalListPage kind={MOVEMENT_JOURNAL_KIND} />;
}
