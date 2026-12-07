import React from 'react';
import { inventJournalTransCountApi } from '../api/inventJournalTransMovementApi';
import { InventJournalDetailsRoute } from '../components/InventJournalDetailsRoute';
import { COUNTING_JOURNAL_KIND } from '../components/inventJournalKinds';

/** Route entry: /inventory/InventJournalTransCount/:journalId. */
export function InventJournalTransCountDetailsPage(): React.ReactElement {
  return (
    <InventJournalDetailsRoute kind={COUNTING_JOURNAL_KIND} source={inventJournalTransCountApi} />
  );
}
