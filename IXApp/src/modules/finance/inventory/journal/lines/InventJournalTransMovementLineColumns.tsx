import React from 'react';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { LookupGridField } from '@shared/components/lookups/LookupGridField';
import {
  salesOrderLinesApi,
  type SalesItem,
} from '@modules/finance/accounts-receivable/sales-order/api/salesOrderLinesApi';
import { salesOrderQueryKeys } from '@modules/finance/accounts-receivable/queries/accountsReceivableQueryKeys';
import { DataGridLookupField } from '@shared/components/lookups/DataGridLookupField';
import type { InventJournalLookups } from '../api/inventJournalApi';
import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';
import { fetchOffsetAccounts } from '../api/inventJournalTransMovementApi';
import type { InventJournalTransMovementLine } from '../details/inventJournalTransMovementModel';

type Option = { code: string; description: string };
const options = (rows: Option[] | undefined) =>
  (rows ?? []).map((x) => ({ value: x.code, label: x.code }));

/** D365 movement journal lines: date, item, inventory dimensions, quantity, cost and offset account. */
export function buildInventJournalTransMovementLineColumns({
  t,
  lookups,
  company,
  offsetText,
  onOffsetLabel,
}: {
  t: (key: string, fallback: string) => string;
  lookups: InventJournalLookups | undefined;
  company: string;
  offsetText: (ledgerDimension: number) => string;
  onOffsetLabel: (ledgerDimension: number, label: string) => void;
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
      headerName: 'inventJournalTransMovement.fields.itemNumber',
      width: 140,
      editable: true,
      getDetailHref: (row) =>
        row.itemId ? INVENTORY_ROUTE_PATHS.releasedProductDetails(row.itemId) : undefined,
      // The released-item lookup of the sales order lines (server paged, searchable).
      renderEditCell: ({ value, onChange, disabled }) => (
        <LookupGridField<SalesItem>
          name="itemId"
          gridCell
          label={t('inventJournalTransMovement.fields.itemNumber', 'Item number')}
          value={value ? String(value) : null}
          valueField="itemNumber"
          labelField="itemNumber"
          queryKey={salesOrderQueryKeys.lookup(company, 'items')}
          fetchPage={salesOrderLinesApi.items}
          columns={[
            { field: 'itemNumber', header: t('salesOrder.itemNumber', 'Item number') },
            { field: 'name', header: t('fields.name', 'Name') },
            { field: 'unit', header: t('salesOrder.unit', 'Unit') },
          ]}
          disabled={disabled}
          onChange={(next) => onChange(next == null ? '' : String(next))}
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
      headerName: 'inventJournalTransMovement.fields.site',
      width: 95,
      editable: true,
      type: 'singleSelect',
      valueOptions: options(lookups?.sites),
    },
    {
      field: 'inventLocationId',
      headerName: 'inventJournalTransMovement.fields.warehouse',
      width: 110,
      editable: true,
      type: 'singleSelect',
      valueOptions: options(lookups?.warehouses),
    },
    {
      field: 'inventBatchId',
      headerName: 'inventJournalTransMovement.fields.batchNumber',
      width: 120,
      editable: true,
    },
    {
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
      type: 'singleSelect',
      valueOptions: options(lookups?.units),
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
      renderEditCell: ({ value, onChange, disabled }) => (
        <DataGridLookupField
          name="ledgerDimension"
          label={t('inventJournalTransMovement.fields.offsetAccount', 'Offset account')}
          value={Number(value) || null}
          options={
            Number(value) ? [{ id: Number(value), code: offsetText(Number(value)), name: '' }] : []
          }
          queryKey={['inventory', 'movement-journal', company, 'offset-accounts']}
          fetchPage={fetchOffsetAccounts}
          searchable
          sideMode="server"
          disabled={disabled}
          onChange={(next, option) => {
            const selected = Array.isArray(option) ? option[0] : option;
            if (selected) onOffsetLabel(Number(next), selected.code);
            onChange(Number(next) || 0);
          }}
        />
      ),
    },
  ];
}

/**
 * D365 counting journal lines: item and storage dimensions, the on-hand frozen on the line, the
 * counted quantity entered and the difference (Quantity) that posting books as profit or loss.
 * The basic counting journal counts per site and warehouse, in the item's inventory unit.
 */
export function buildInventJournalTransCountLineColumns({
  lookups,
}: {
  lookups: InventJournalLookups | undefined;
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
      headerName: 'inventJournalTransMovement.fields.itemNumber',
      width: 140,
      editable: true,
      getDetailHref: (row) =>
        row.itemId ? INVENTORY_ROUTE_PATHS.releasedProductDetails(row.itemId) : undefined,
      // The released-item lookup of the sales order lines (server paged, searchable).
      renderEditCell: ({ value, onChange, disabled }) => (
        <LookupGridField<SalesItem>
          name="itemId"
          gridCell
          label={t('inventJournalTransMovement.fields.itemNumber', 'Item number')}
          value={value ? String(value) : null}
          valueField="itemNumber"
          labelField="itemNumber"
          queryKey={salesOrderQueryKeys.lookup(company, 'items')}
          fetchPage={salesOrderLinesApi.items}
          columns={[
            { field: 'itemNumber', header: t('salesOrder.itemNumber', 'Item number') },
            { field: 'name', header: t('fields.name', 'Name') },
            { field: 'unit', header: t('salesOrder.unit', 'Unit') },
          ]}
          disabled={disabled}
          onChange={(next) => onChange(next == null ? '' : String(next))}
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
      headerName: 'inventJournalTransMovement.fields.site',
      width: 95,
      editable: true,
      type: 'singleSelect',
      valueOptions: options(lookups?.sites),
    },
    {
      field: 'inventLocationId',
      headerName: 'inventJournalTransMovement.fields.warehouse',
      width: 110,
      editable: true,
      type: 'singleSelect',
      valueOptions: options(lookups?.warehouses),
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
