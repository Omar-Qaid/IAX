import React from 'react';
import { inventJournalTransTransferApi } from '../api/inventJournalTransMovementApi';
import { InventJournalDetailsRoute } from '../components/InventJournalDetailsRoute';
import { TRANSFER_JOURNAL_KIND } from '../components/inventJournalKinds';

/** Route entry: /inventory/InventJournalTransTransfer/:journalId. */
export function InventJournalTransTransferDetailsPage(): React.ReactElement {
  return (
    <InventJournalDetailsRoute
      kind={TRANSFER_JOURNAL_KIND}
      source={inventJournalTransTransferApi}
    />
  );
}
