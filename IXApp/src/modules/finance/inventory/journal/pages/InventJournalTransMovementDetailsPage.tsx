import React from 'react';
import { inventJournalTransMovementApi } from '../api/inventJournalTransMovementApi';
import { InventJournalDetailsRoute } from '../components/InventJournalDetailsRoute';
import { MOVEMENT_JOURNAL_KIND } from '../components/inventJournalKinds';

/** Route entry: /inventory/InventJournalTransMovement/:journalId. */
export function InventJournalTransMovementDetailsPage(): React.ReactElement {
  return (
    <InventJournalDetailsRoute
      kind={MOVEMENT_JOURNAL_KIND}
      source={inventJournalTransMovementApi}
    />
  );
}
