import {
  NEW_TRANSFER_ID,
  newTransferDocument,
  toTransferDocument,
  type InventTransferOrder,
  type InventTransferOrderListRow,
  type InventTransferOrderDocument,
} from '../details/inventTransferOrderModel';
export * from '../details/inventTransferOrderModel';
import { isAxiosError } from 'axios';
import { apiClient } from '@core/api/apiClient';
import { ApiError } from '@core/api/apiError';
import type { MasterDetailDocumentSource } from '@patterns/master-detail';

const endpoint = '/v1/InventTransferOrder';
const today = () => new Date().toISOString().slice(0, 10);

/** The transfer order endpoints answer the object itself, or `{ error }` when refused. */
async function call<T>(request: () => Promise<{ data: T }>): Promise<T> {
  try {
    return (await request()).data;
  } catch (cause) {
    if (isAxiosError(cause)) {
      const body = cause.response?.data as { error?: string } | undefined;
      throw new ApiError(body?.error || cause.message, cause.response?.status ?? 500);
    }
    throw cause;
  }
}

export interface InventTransferOrderInput {
  transferId: string;
  inventSiteId: string;
  inventLocationIdFrom: string;
  inventLocationIdTransit: string;
  inventLocationIdTo: string;
  shipDate: string;
  receiveDate: string;
  lines: Array<{ itemId: string; unitId: string; qtyTransfer: number }>;
}

export const inventTransferOrderApi = {
  list: (signal?: AbortSignal) =>
    call(() => apiClient.get<InventTransferOrderListRow[]>(endpoint, { signal })),
  get: (transferId: string, signal?: AbortSignal) =>
    call(() =>
      apiClient.get<InventTransferOrder>(`${endpoint}/${encodeURIComponent(transferId)}`, {
        signal,
      })
    ),
  create: (input: InventTransferOrderInput) => call(() => apiClient.post<InventTransferOrder>(endpoint, input)),
  /** Replaces a Created (nothing shipped) order's header and lines, keeping its number. */
  update: (transferId: string, input: InventTransferOrderInput) =>
    call(() =>
      apiClient.put<InventTransferOrder>(`${endpoint}/${encodeURIComponent(transferId)}`, input)
    ),
  /** Deletes a Created (nothing shipped) order. */
  delete: (transferId: string) =>
    call(() => apiClient.delete<unknown>(`${endpoint}/${encodeURIComponent(transferId)}`)),
  /** Ships or receives every remaining quantity of the order (D365 quantity "All"). */
  post: (order: InventTransferOrder, action: 'ship' | 'receive') =>
    call(() =>
      apiClient.post<InventTransferOrder>(
        `${endpoint}/${encodeURIComponent(order.transferId)}/${action}`,
        {
          requestId: crypto.randomUUID(),
          transDate: today(),
          quantities: Object.fromEntries(
            order.lines
              .map((line) => [
                line.lineNum,
                action === 'ship' ? line.qtyRemainShip : line.qtyShipped - line.qtyReceived,
              ])
              .filter(([, qty]) => Number(qty) > 0)
          ),
        }
      )
    ),
};

/**
 * Transfer order document source. A transfer order is created with its lines in one call (the
 * number comes from the transfer order number sequence). While it is Created and nothing has
 * shipped it can still be changed (saved as a replacement) or deleted, as in D365.
 */
export const inventTransferOrderSource: MasterDetailDocumentSource<InventTransferOrderDocument> = {
  queryKey: ['inventory', 'transfer-orders'],
  async list(_company, signal) {
    return (await inventTransferOrderApi.list(signal)).map((row) => ({
      ...newTransferDocument(),
      id: row.transferId,
      title: row.transferId,
      subtitle: `${row.inventLocationIdFrom} → ${row.inventLocationIdTo}`,
      transferId: row.transferId,
      transferStatus: row.transferStatus,
      inventLocationIdFrom: row.inventLocationIdFrom,
      inventLocationIdTransit: row.inventLocationIdTransit,
      inventLocationIdTo: row.inventLocationIdTo,
      shipDate: row.shipDate.slice(0, 10),
      receiveDate: row.receiveDate.slice(0, 10),
      isNew: false,
    }));
  },
  async get(_company, id, signal) {
    return id === NEW_TRANSFER_ID
      ? newTransferDocument()
      : toTransferDocument(await inventTransferOrderApi.get(id, signal));
  },
  async save(_company, document) {
    const input = {
      transferId: document.isNew ? '' : document.transferId,
      inventSiteId: '',
      inventLocationIdFrom: document.inventLocationIdFrom,
      inventLocationIdTransit: document.inventLocationIdTransit,
      inventLocationIdTo: document.inventLocationIdTo,
      shipDate: document.shipDate,
      receiveDate: document.receiveDate,
      lines: document.lines.map((line) => ({
        itemId: line.itemId,
        unitId: line.unitId,
        qtyTransfer: Number(line.qtyTransfer),
      })),
    };
    return toTransferDocument(
      document.isNew
        ? await inventTransferOrderApi.create(input)
        : await inventTransferOrderApi.update(document.transferId, input)
    );
  },
  validate(document) {
    if (!document.inventLocationIdFrom || !document.inventLocationIdTo)
      throw new Error('Select the From and To warehouse.');
    if (document.inventLocationIdFrom === document.inventLocationIdTo)
      throw new Error('From and To warehouse must be different.');
    if (document.receiveDate < document.shipDate)
      throw new Error('The receipt date cannot be before the ship date.');
    if (document.lines.length === 0) throw new Error('Add at least one line.');
    document.lines.forEach((line, index) => {
      const at = `Line ${index + 1}`;
      if (!line.itemId) throw new Error(`${at}: select an item number.`);
      if (!(Number(line.qtyTransfer) > 0)) throw new Error(`${at}: enter a transfer quantity.`);
      if (!line.unitId) throw new Error(`${at}: select a unit.`);
    });
  },
};
