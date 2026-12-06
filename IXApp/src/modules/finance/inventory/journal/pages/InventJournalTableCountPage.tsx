import React from 'react';
import { InventJournalListPage } from '../components/InventJournalListPage';
import { COUNTING_JOURNAL_KIND } from '../components/inventJournalKinds';

/** D365 Inventory management > Journal entries > Item counting > Counting (InventJournalTable, type Counting). */
export function InventJournalTableCountPage(): React.ReactElement {
  return <InventJournalListPage kind={COUNTING_JOURNAL_KIND} />;
}
