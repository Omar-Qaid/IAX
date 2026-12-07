import { isAxiosError } from 'axios';
import { apiClient } from '@core/api/apiClient';
import { ApiError } from '@core/api/apiError';
import type {
  MasterDetailDocumentRecord,
  MasterDetailDocumentSource,
} from '@patterns/master-detail';

/** D365 InventTransferStatus. */
export const TRANSFER_STATUS = { Created: 0, Shipped: 1, Received: 2, Cancelled: 3 } as const;

export interface InventTransferLine {
  lineNum: number;
  itemId: string;
  unitId: string;
  qtyTransfer: number;
  qtyShipped: number;
  qtyRemainShip: number;
  qtyReceived: number;
  qtyRemainReceive: number;
  remainStatus: number;
  inventTransId: string;
  inventTransIdTransitTo: string;
  inventTransIdTransitFrom: string;
  inventTransIdReceive: string;
}

export interface InventTransferOrder {
  transferId: string;
  transferStatus: number;
  inventLocationIdFrom: string;
  inventLocationIdTransit: string;
  inventLocationIdTo: string;
  shipDate: string;
  receiveDate: string;
  lines: InventTransferLine[];
}

export interface InventTransferOrderListRow {
  transferId: string;
  transferStatus: number;
  inventLocationIdFrom: string;
  inventLocationIdTransit: string;
  inventLocationIdTo: string;
  shipDate: string;
  receiveDate: string;
  lineCount: number;
}

/** A transfer order line in the page. New lines carry a `new-` id until the order is saved. */
export interface InventTransferOrderLine extends InventTransferLine {
  id: string;
}

/** InventTransferTable with its lines, as the transfer order page edits it. */
export interface InventTransferOrderDocument extends MasterDetailDocumentRecord<InventTransferOrderLine> {
  transferId: string;
  transferStatus: number;
  inventLocationIdFrom: string;
  inventLocationIdTransit: string;
  inventLocationIdTo: string;
  shipDate: string;
  receiveDate: string;
  /** Not yet created: the page composes header and lines, Save creates the order. */
  isNew: boolean;
}

/** The route id of a transfer order being created. */
export const NEW_TRANSFER_ID = 'new';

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

export const inventTransferOrderApi = {
  list: (signal?: AbortSignal) =>
    call(() => apiClient.get<InventTransferOrderListRow[]>(endpoint, { signal })),
  get: (transferId: string, signal?: AbortSignal) =>
    call(() =>
      apiClient.get<InventTransferOrder>(`${endpoint}/${encodeURIComponent(transferId)}`, {
        signal,
      })
    ),
  create: (input: {
    transferId: string;
    inventSiteId: string;
    inventLocationIdFrom: string;
    inventLocationIdTransit: string;
    inventLocationIdTo: string;
    shipDate: string;
    receiveDate: string;
    lines: Array<{ itemId: string; unitId: string; qtyTransfer: number }>;
  }) => call(() => apiClient.post<InventTransferOrder>(endpoint, input)),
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

export function toTransferDocument(order: InventTransferOrder): InventTransferOrderDocument {
  return {
    id: order.transferId,
    title: order.transferId,
    subtitle: `${order.inventLocationIdFrom} → ${order.inventLocationIdTo}`,
    transferId: order.transferId,
    transferStatus: order.transferStatus,
    inventLocationIdFrom: order.inventLocationIdFrom,
    inventLocationIdTransit: order.inventLocationIdTransit,
    inventLocationIdTo: order.inventLocationIdTo,
    shipDate: order.shipDate.slice(0, 10),
    receiveDate: order.receiveDate.slice(0, 10),
    isNew: false,
    lines: order.lines.map((line) => ({ ...line, id: String(line.lineNum) })),
  };
}

export function newTransferDocument(): InventTransferOrderDocument {
  return {
    id: NEW_TRANSFER_ID,
    title: '',
    transferId: '',
    transferStatus: TRANSFER_STATUS.Created,
    inventLocationIdFrom: '',
    inventLocationIdTransit: '',
    inventLocationIdTo: '',
    shipDate: today(),
    receiveDate: today(),
    isNew: true,
    lines: [],
  };
}

export function newTransferLine(document: InventTransferOrderDocument): InventTransferOrderLine {
  return {
    id: `new-${crypto.randomUUID()}`,
    lineNum: document.lines.length + 1,
    itemId: '',
    unitId: '',
    qtyTransfer: 0,
    qtyShipped: 0,
    qtyRemainShip: 0,
    qtyReceived: 0,
    qtyRemainReceive: 0,
    remainStatus: 0,
    inventTransId: '',
    inventTransIdTransitTo: '',
    inventTransIdTransitFrom: '',
    inventTransIdReceive: '',
  };
}

/**
 * Transfer order document source. A transfer order is created with its lines in one call (the
 * number comes from the transfer order number sequence); after that the order changes only by
 * shipping and receiving.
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
    if (!document.isNew)
      throw new Error('A created transfer order changes by shipping and receiving.');
    return toTransferDocument(
      await inventTransferOrderApi.create({
        transferId: '',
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
      })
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
