import React from 'react';
import { ReleasedProductLookupField } from '@modules/Shared/components/released-product-lookup';
import type { ColumnDef } from '@shared/components/data-grid/types';
import type { InventJournalLookups } from '../../journal/api/inventJournalApi';
import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';
import { UnitLookupField } from '@modules/Shared/components/unit-lookup';
import type {
  InventTransferOrderDocument,
  InventTransferOrderLine,
} from '../details/inventTransferOrderModel';
import { PRODUCT_INFORMATION_ROUTE_PATHS } from '@modules/finance/product-information/routes/productInformationRoutePaths';
type Option = { code: string; description: string };
const options = (rows: Option[] | undefined) =>
  (rows ?? []).map((x) => ({ value: x.code, label: x.code }));
export function buildInventTransferOrderLineColumns(
  document: InventTransferOrderDocument | null | undefined,
  data: InventJournalLookups | undefined
): ColumnDef<InventTransferOrderLine>[] {
  const lookups = { data };
  const productName = (itemId: string) =>
    data?.items.find((x) => x.code === itemId)?.description ?? '';
  return [
    {
      field: 'itemId',
      preview: { entity: 'releasedProduct' },
      headerName: 'inventTransferOrder.fields.itemNumber',
      width: 130,
      editable: true,
      getDetailHref: (row) =>
        row.itemId ? PRODUCT_INFORMATION_ROUTE_PATHS.releasedProductDetails(row.itemId) : undefined,
      // The shared released-products lookup, as on sales order and journal lines.
      renderEditCell: ({ value, onChange, disabled }) =>
        React.createElement(ReleasedProductLookupField, {
          value: value ? String(value) : null,
          disabled,
          onChange: (itemNumber: string) => onChange(itemNumber),
        }),
    },
    {
      field: 'qtyTransfer',
      headerName: 'inventTransferOrder.fields.transferQuantity',
      width: 110,
      type: 'number',
      align: 'right',
      editable: true,
    },
    {
      field: 'shipDate' as keyof InventTransferOrderLine & string,
      headerName: 'inventTransferOrder.fields.shipDate',
      width: 110,
      valueGetter: () => document?.shipDate ?? '',
    },
    {
      field: 'receiveDate' as keyof InventTransferOrderLine & string,
      headerName: 'inventTransferOrder.fields.receiptDate',
      width: 110,
      valueGetter: () => document?.receiveDate ?? '',
    },
    {
      field: 'productName' as keyof InventTransferOrderLine & string,
      headerName: 'inventTransferOrder.fields.productName',
      minWidth: 200,
      flex: 1,
      valueGetter: ({ row }) => productName(row.itemId),
    },
    {
      field: 'unitId',
      headerName: 'inventTransferOrder.fields.unit',
      width: 80,
      editable: true,
      // Shared D365 unit lookup, as on sales order lines.
      renderEditCell: ({ value, onChange, disabled }) =>
        React.createElement(UnitLookupField, {
          value: value ? String(value) : '',
          disabled,
          onChange: (unit: string) => onChange(unit),
        }),
    },
    {
      field: 'qtyShipped',
      headerName: 'inventTransferOrder.fields.shippedQuantity',
      width: 110,
      type: 'number',
      align: 'right',
    },
    {
      field: 'qtyReceived',
      headerName: 'inventTransferOrder.fields.receivedQuantity',
      width: 110,
      type: 'number',
      align: 'right',
    },
  ];
}
