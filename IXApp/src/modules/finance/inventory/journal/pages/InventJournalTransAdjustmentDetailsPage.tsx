import React from 'react';
import { inventJournalTransAdjustmentApi } from '../api/inventJournalTransMovementApi';
import { InventJournalDetailsRoute } from '../components/InventJournalDetailsRoute';
import { ADJUSTMENT_JOURNAL_KIND } from '../components/inventJournalKinds';

/** Route entry: /inventory/InventJournalTransLossProfit/:journalId. */
export function InventJournalTransAdjustmentDetailsPage(): React.ReactElement {
  return (
    <InventJournalDetailsRoute
      kind={ADJUSTMENT_JOURNAL_KIND}
      source={inventJournalTransAdjustmentApi}
    />
  );
}
