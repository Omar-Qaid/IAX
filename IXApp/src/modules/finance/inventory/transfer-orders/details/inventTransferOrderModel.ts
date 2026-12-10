import type { MasterDetailDocumentRecord } from '@patterns/master-detail';
import { todayIsoDate } from '@core/utilities/dateUtils';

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
  /** InventTransferTable RecId, for attachments. */
  recId?: number;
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
  recId: number;
}

/** The route id of a transfer order being created. */
export const NEW_TRANSFER_ID = 'new';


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
    recId: order.recId ?? 0,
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
    shipDate: todayIsoDate(),
    receiveDate: todayIsoDate(),
    isNew: true,
    recId: 0,
    lines: [],
  };
}

export function newTransferLine(document: InventTransferOrderDocument): InventTransferOrderLine {
  return {
    id: `new-${crypto.randomUUID()}`,
    lineNum: Math.max(0, ...document.lines.map((line) => line.lineNum)) + 1,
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
