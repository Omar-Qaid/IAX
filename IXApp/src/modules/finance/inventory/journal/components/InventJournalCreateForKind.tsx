import React from 'react';
import type { InventJournal } from '../api/inventJournalApi';
import { InventJournalCreateDialog } from './InventJournalCreateDialog';
import { InventJournalCountingCreateDialog } from './InventJournalCountingCreateDialog';
import { COUNTING_JOURNAL_KIND, type InventJournalKind } from './inventJournalKinds';

/** The D365 Create inventory journal drawer of the journal type: counting has its own variant. */
export function InventJournalCreateForKind({
  kind,
  ...props
}: {
  kind: InventJournalKind;
  open: boolean;
  onClose: () => void;
  onCreated: (journal: InventJournal) => void;
}): React.ReactElement {
  return kind.journalType === COUNTING_JOURNAL_KIND.journalType ? (
    <InventJournalCountingCreateDialog {...props} />
  ) : (
    <InventJournalCreateDialog kind={kind} {...props} />
  );
}
