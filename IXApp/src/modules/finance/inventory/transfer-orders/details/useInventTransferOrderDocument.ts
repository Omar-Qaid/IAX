import { useMasterDetailDocument } from '@patterns/master-detail';
import { inventTransferOrderSource } from '../api/inventTransferOrderApi';
import type {
  InventTransferOrderDocument,
  InventTransferOrderLine,
} from './inventTransferOrderModel';

export function useInventTransferOrderDocument(options: {
  company: string;
  documentId: string;
  canEdit: boolean;
}) {
  return useMasterDetailDocument<InventTransferOrderLine, InventTransferOrderDocument>({
    ...options,
    source: inventTransferOrderSource,
  });
}
