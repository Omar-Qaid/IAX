import React from 'react';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { ReleasedProductLookupField } from '@modules/Shared/components/released-product-lookup';
import {
  SiteLookupField,
  WarehouseLookupField,
} from '@modules/Shared/components/site-warehouse-lookup';
import type { InventJournalLookups } from '../api/inventJournalApi';
import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';
import { UnitLookupField } from '@modules/Shared/components/unit-lookup';
import { LedgerAccountLookupField } from '@modules/Shared/components/ledger-account-lookup';
import type { InventJournalTransMovementLine } from '../details/inventJournalTransMovementModel';
import { PRODUCT_INFORMATION_ROUTE_PATHS } from '@modules/finance/product-information/routes/productInformationRoutePaths';

/** Columns the basic transfer journal does not take: it moves site and warehouse only, at cost. */
const NOT_ON_TRANSFER = new Set<string>([
  'inventBatchId',
  'inventSerialId',
  'wmsLocationId',
  'costPrice',
]);

/**
 * D365 movement, inventory adjustment and transfer journal lines: date, item, inventory
 * dimensions, quantity and cost. Only the movement journal has an offset account; the transfer
 * journal adds the To site and To warehouse after the warehouse.
 */
export function buildInventJournalTransMovementLineColumns({
  t,
  lookups,
  offsetText,
  onOffsetLabel,
  offsetAccount = true,
  transfer = false,
}: {
  t: (key: string, fallback: string) => string;
  lookups: InventJournalLookups | undefined;
  offsetText: (ledgerDimension: number) => string;
  onOffsetLabel: (ledgerDimension: number, label: string) => void;
  offsetAccount?: boolean;
  transfer?: boolean;
}): ColumnDef<InventJournalTransMovementLine>[] {
  const productName = (itemId: string) =>
    lookups?.items.find((x) => x.code === itemId)?.description ?? '';
  const toColumns: ColumnDef<InventJournalTransMovementLine>[] = [
    {
      field: 'toInventSiteId',
      preview: { entity: 'inventSite' },
      headerName: 'inventJournalTransfer.fields.toSite',
      width: 95,
      editable: true,
      renderEditCell: ({ value, onChange, disabled }) => (
        <SiteLookupField
          label={t('inventJournalTransfer.fields.toSite', 'To site')}
          value={value ? String(value) : ''}
          disabled={disabled}
          onChange={(site) => onChange(site)}
        />
      ),
    },
    {
      field: 'toInventLocationId',
      preview: { entity: 'inventLocation' },
      headerName: 'inventJournalTransfer.fields.toWarehouse',
      width: 120,
      editable: true,
      renderEditCell: ({ row, value, onChange, disabled }) => (
        <WarehouseLookupField
          label={t('inventJournalTransfer.fields.toWarehouse', 'To warehouse')}
          value={value ? String(value) : ''}
          siteId={row.toInventSiteId}
          disabled={disabled}
          onChange={(warehouse) => onChange(warehouse)}
        />
      ),
    },
  ];
  const columns: ColumnDef<InventJournalTransMovementLine>[] = [
    {
      field: 'transDate',
      headerName: 'inventJournalTransMovement.fields.date',
      width: 110,
      type: 'date',
      editable: true,
      valueGetter: ({ row }) => row.transDate?.slice(0, 10),
    },
    {
      field: 'itemId',
      preview: { entity: 'releasedProduct' },
      headerName: 'inventJournalTransMovement.fields.itemNumber',
      width: 140,
      editable: true,
      getDetailHref: (row) =>
        row.itemId ? PRODUCT_INFORMATION_ROUTE_PATHS.releasedProductDetails(row.itemId) : undefined,
      // The released-item lookup of the sales order lines (server paged, searchable).
      renderEditCell: ({ value, onChange, disabled }) => (
        <ReleasedProductLookupField
          label={t('inventJournalTransMovement.fields.itemNumber', 'Item number')}
          value={value ? String(value) : null}
          disabled={disabled}
          onChange={(itemNumber) => onChange(itemNumber)}
        />
      ),
    },
    {
      field: 'productName' as keyof InventJournalTransMovementLine & string,
      headerName: 'inventJournalTransMovement.fields.productName',
      minWidth: 200,
      flex: 1,
      valueGetter: ({ row }) => productName(row.itemId),
    },
    {
      field: 'inventSiteId',
      preview: { entity: 'inventSite' },
      headerName: 'inventJournalTransMovement.fields.site',
      width: 95,
      editable: true,
      // Shared D365 site editor, as on sales order lines.
      renderEditCell: ({ value, onChange, disabled }) => (
        <SiteLookupField
          label={t('inventJournalTransMovement.fields.site', 'Site')}
          value={value ? String(value) : ''}
          disabled={disabled}
          onChange={(site) => onChange(site)}
        />
      ),
    },
    {
      field: 'inventLocationId',
      preview: { entity: 'inventLocation' },
      headerName: 'inventJournalTransMovement.fields.warehouse',
      width: 110,
      editable: true,
      // Shared D365 warehouse editor: only the warehouses of the line's site.
      renderEditCell: ({ row, value, onChange, disabled }) => (
        <WarehouseLookupField
          label={t('inventJournalTransMovement.fields.warehouse', 'Warehouse')}
          value={value ? String(value) : ''}
          siteId={row.inventSiteId}
          disabled={disabled}
          onChange={(warehouse) => onChange(warehouse)}
        />
      ),
    },
    {
      field: 'inventBatchId',
      headerName: 'inventJournalTransMovement.fields.batchNumber',
      width: 120,
      editable: true,
    },
    {
      // D365 inventory dimension: required when the item's tracking dimension group tracks serials.
      field: 'inventSerialId',
      headerName: 'inventJournalTransMovement.fields.serialNumber',
      width: 120,
      editable: true,
    },
    {
      preview: { entity: 'wmsLocation' },
      field: 'wmsLocationId',
      headerName: 'inventJournalTransMovement.fields.location',
      width: 110,
      editable: true,
    },
    {
      field: 'qty',
      headerName: 'inventJournalTransMovement.fields.quantity',
      width: 95,
      type: 'number',
      align: 'right',
      editable: true,
    },
    {
      field: 'unit',
      headerName: 'inventJournalTransMovement.fields.unit',
      width: 75,
      editable: true,
      // Shared D365 unit lookup, as on sales order lines.
      renderEditCell: ({ value, onChange, disabled }) => (
        <UnitLookupField
          label={t('inventJournalTransMovement.fields.unit', 'Unit')}
          value={value ? String(value) : ''}
          disabled={disabled}
          onChange={(unit) => onChange(unit)}
        />
      ),
    },
    {
      field: 'costPrice',
      headerName: 'inventJournalTransMovement.fields.costPrice',
      width: 100,
      type: 'number',
      align: 'right',
      editable: true,
    },
    {
      field: 'costAmount',
      headerName: 'inventJournalTransMovement.fields.costAmount',
      width: 110,
      type: 'number',
      align: 'right',
    },
    {
      field: 'ledgerDimension',
      headerName: 'inventJournalTransMovement.fields.offsetAccount',
      width: 190,
      editable: true,
      renderCell: ({ row }) => offsetText(row.ledgerDimension),
      // Shared D365 ledger account lookup.
      renderEditCell: ({ value, onChange, disabled }) => (
        <LedgerAccountLookupField
          label={t('inventJournalTransMovement.fields.offsetAccount', 'Offset account')}
          value={Number(value) || null}
          displayText={Number(value) ? offsetText(Number(value)) : ''}
          disabled={disabled}
          onChange={(ledgerDimension, option) => {
            if (option) onOffsetLabel(ledgerDimension, option.code || option.name);
            onChange(ledgerDimension);
          }}
        />
      ),
    },
  ];
  return columns.flatMap((column) => {
    if (column.field === 'ledgerDimension' && !offsetAccount) return [];
    if (transfer && NOT_ON_TRANSFER.has(String(column.field))) return [];
    return transfer && column.field === 'inventLocationId' ? [column, ...toColumns] : [column];
  });
}

/**
 * D365 counting journal lines: item and storage dimensions, the on-hand frozen on the line, the
 * counted quantity entered and the difference (Quantity) that posting books as profit or loss.
 * The basic counting journal counts per site and warehouse, in the item's inventory unit.
 */
export function buildInventJournalTransCountLineColumns({
  lookups,
  t,
}: {
  lookups: InventJournalLookups | undefined;
  t: (key: string, fallback: string) => string;
}): ColumnDef<InventJournalTransMovementLine>[] {
  const productName = (itemId: string) =>
    lookups?.items.find((x) => x.code === itemId)?.description ?? '';
  return [
    {
      field: 'transDate',
      headerName: 'inventJournalTransMovement.fields.date',
      width: 110,
      type: 'date',
      editable: true,
      valueGetter: ({ row }) => row.transDate?.slice(0, 10),
    },
    {
      field: 'itemId',
      preview: { entity: 'releasedProduct' },
      headerName: 'inventJournalTransMovement.fields.itemNumber',
      width: 140,
      editable: true,
      getDetailHref: (row) =>
        row.itemId ? PRODUCT_INFORMATION_ROUTE_PATHS.releasedProductDetails(row.itemId) : undefined,
      // The released-item lookup of the sales order lines (server paged, searchable).
      renderEditCell: ({ value, onChange, disabled }) => (
        <ReleasedProductLookupField
          label={t('inventJournalTransMovement.fields.itemNumber', 'Item number')}
          value={value ? String(value) : null}
          disabled={disabled}
          onChange={(itemNumber) => onChange(itemNumber)}
        />
      ),
    },
    {
      field: 'productName' as keyof InventJournalTransMovementLine & string,
      headerName: 'inventJournalTransMovement.fields.productName',
      minWidth: 200,
      flex: 1,
      valueGetter: ({ row }) => productName(row.itemId),
    },
    {
      field: 'inventSiteId',
      preview: { entity: 'inventSite' },
      headerName: 'inventJournalTransMovement.fields.site',
      width: 95,
      editable: true,
      // Shared D365 site editor, as on sales order lines.
      renderEditCell: ({ value, onChange, disabled }) => (
        <SiteLookupField
          label={t('inventJournalTransMovement.fields.site', 'Site')}
          value={value ? String(value) : ''}
          disabled={disabled}
          onChange={(site) => onChange(site)}
        />
      ),
    },
    {
      field: 'inventLocationId',
      preview: { entity: 'inventLocation' },
      headerName: 'inventJournalTransMovement.fields.warehouse',
      width: 110,
      editable: true,
      // Shared D365 warehouse editor: only the warehouses of the line's site.
      renderEditCell: ({ row, value, onChange, disabled }) => (
        <WarehouseLookupField
          label={t('inventJournalTransMovement.fields.warehouse', 'Warehouse')}
          value={value ? String(value) : ''}
          siteId={row.inventSiteId}
          disabled={disabled}
          onChange={(warehouse) => onChange(warehouse)}
        />
      ),
    },
    {
      field: 'inventOnHand',
      headerName: 'inventJournalCount.fields.onHand',
      width: 100,
      type: 'number',
      align: 'right',
    },
    {
      field: 'counted',
      headerName: 'inventJournalCount.fields.counted',
      width: 100,
      type: 'number',
      align: 'right',
      editable: true,
    },
    {
      field: 'qty',
      headerName: 'inventJournalTransMovement.fields.quantity',
      width: 100,
      type: 'number',
      align: 'right',
    },
    {
      field: 'unit',
      headerName: 'inventJournalTransMovement.fields.unit',
      width: 75,
    },
  ];
}
