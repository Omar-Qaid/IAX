import type { DetailSectionConfig } from '@patterns/list-details/types';
import type { InventJournalLookups } from '../../journal/api/inventJournalApi';
import type { InventTransferOrderDocument } from './inventTransferOrderModel';
import type { SiteWarehouseOption } from '@modules/Shared/components/site-warehouse-lookup';
import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';
export const HEADER_FIELDS = [
  'inventLocationIdFrom',
  'inventLocationIdTo',
  'shipDate',
  'receiveDate',
];
export function buildInventTransferOrderHeaderSections(
  document: InventTransferOrderDocument | null | undefined,
  data: InventJournalLookups | undefined,
  status: number,
  statusLabel: (value: number) => string,
  label: (key: string, fallback: string) => string,
  heading: (key: string, fallback: string) => string,
  /** The sales order's site/warehouse source; the same warehouses every document offers. */
  sharedWarehouses?: SiteWarehouseOption[]
) {
  const lookups = { data };
  const warehouseOptions = sharedWarehouses
    ? sharedWarehouses.map((x) => ({
        value: x.id,
        label: x.name ? `${x.code} - ${x.name}` : x.code,
      }))
    : (lookups.data?.warehouses ?? []).map((x) => ({
        value: x.code,
        label: x.description ? `${x.code} - ${x.description}` : x.code,
      }));
  const values = {
    transferId: document?.transferId ?? '',
    transferStatus: statusLabel(status),
    inventLocationIdFrom: document?.inventLocationIdFrom ?? '',
    inventLocationIdTransit: document?.inventLocationIdTransit ?? '',
    inventLocationIdTo: document?.inventLocationIdTo ?? '',
    shipDate: document?.shipDate ?? '',
    receiveDate: document?.receiveDate ?? '',
  };
  const fieldSection = (
    id: string,
    title: string,
    groups: DetailSectionConfig['groups']
  ): DetailSectionConfig => ({
    id,
    title,
    visualVariant: 'legalEntity',
    gridTemplateColumns: 'repeat(5, minmax(150px, 1fr))',
    groups,
  });
  const fromField = {
    name: 'inventLocationIdFrom',
    label: label('fromWarehouse', 'From warehouse'),
    type: 'select' as const,
    options: warehouseOptions,
    masterRoute: INVENTORY_ROUTE_PATHS.WAREHOUSES,
  };
  const toField = {
    ...fromField,
    name: 'inventLocationIdTo',
    label: label('toWarehouse', 'To warehouse'),
  };
  const statusField = {
    name: 'transferStatus',
    label: label('transferStatus', 'Transfer status'),
    type: 'display' as const,
  };
  const dateFields = [
    { name: 'shipDate', label: label('shipDate', 'Ship date'), type: 'date' as const },
    { name: 'receiveDate', label: label('receiptDate', 'Receipt date'), type: 'date' as const },
  ];

  const headerSummary = fieldSection(
    'transfer-order-header',
    heading('transferOrderHeader', 'Transfer order header'),
    [
      {
        id: 'overview',
        title: heading('overview', 'Overview'),
        fields: [
          {
            name: 'transferId',
            label: label('transferNumber', 'Transfer number'),
            type: 'display',
          },
        ],
      },
      { id: 'from', fields: [fromField] },
      { id: 'to', fields: [toField] },
      { id: 'dates', fields: dateFields },
      { id: 'status', title: heading('status', 'Status'), fields: [statusField] },
    ]
  );
  const headerSections: DetailSectionConfig[] = [
    fieldSection('general', heading('general', 'General'), [
      { id: 'status', title: heading('status', 'Status'), fields: [statusField] },
      {
        id: 'transferOrder',
        title: heading('transferOrder', 'Transfer order'),
        fields: [
          {
            name: 'transferId',
            label: label('transferNumber', 'Transfer number'),
            type: 'display',
          },
        ],
      },
      { id: 'from', fields: [fromField] },
      {
        id: 'transit',
        fields: [
          {
            name: 'inventLocationIdTransit',
            label: label('transitWarehouse', 'Transit warehouse'),
            type: 'display',
          },
        ],
      },
      { id: 'to', fields: [toField] },
    ]),
    fieldSection('delivery', heading('delivery', 'Delivery'), [
      { id: 'dates', title: heading('delivery', 'Delivery'), fields: dateFields },
    ]),
  ];

  return { values, headerSummary, headerSections };
}
