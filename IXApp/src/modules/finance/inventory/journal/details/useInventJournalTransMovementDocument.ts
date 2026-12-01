import { useMasterDetailDocument } from '@patterns/master-detail';
import type { InventJournalTransMovementApi } from '../api/inventJournalTransMovementApi';
import type {
  InventJournalTransMovementDocument,
  InventJournalTransMovementLine,
} from './inventJournalTransMovementModel';

export interface InventJournalTransMovementDocumentOptions {
  company: string;
  documentId: string;
  source: InventJournalTransMovementApi;
  canEdit: boolean;
}
export function useInventJournalTransMovementDocument(
  options: InventJournalTransMovementDocumentOptions
) {
  return useMasterDetailDocument<
    InventJournalTransMovementLine,
    InventJournalTransMovementDocument
  >(options);
}
