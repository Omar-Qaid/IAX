import type { EnterpriseFilterCondition } from '@shared/components/data-grid/EnterpriseFilterPanel';
import {
  aggregateInventOnHandRows,
  ON_HAND_DIMENSIONS,
} from '../components/aggregateInventOnHandRows';
import React, { useMemo, useState } from 'react';
import { errorMessageOrNull } from '@core/errors/errorMessage';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { SimpleListPage, type EnterpriseListConfig } from '@patterns/simple-list/SimpleListPage';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';
import { inventOnHandApi, type InventOnHandListRow } from '../api/inventOnHandApi';
import {
  InventDimensionsDisplayDialog,
  loadDimensionsDisplay,
  type InventDimensionsDisplay,
  type InventDisplayDimension,
} from '../components/InventDimensionsDisplayDialog';
import { PRODUCT_INFORMATION_ROUTE_PATHS } from '@modules/finance/product-information/routes/productInformationRoutePaths';

const DIMENSIONS_STORAGE_KEY = 'inventory.on-hand.dimensions-display';
/** D365 opens the On-hand list per item number only; dimensions are added from Dimensions. */
const DEFAULT_DISPLAY: InventDimensionsDisplay = { dimensions: [], closedTransactions: false };
const DIMENSION_COLUMNS: Array<[InventDisplayDimension, keyof InventOnHandListRow & string]> = [
  ['site', 'site'],
  ['warehouse', 'warehouse'],
  ['location', 'location'],
  ['batch', 'batchNumber'],
  ['serial', 'serialNumber'],
  ['status', 'inventoryStatus'],
  ['licensePlate', 'licensePlate'],
];

/** D365 Inventory management > Inquiries and reports > On-hand list (InventOnhandItemListPage). */
export function InventOnHandPage(): React.ReactElement {
  const { t, currentLanguage } = useAppTranslation();
  const navigate = useNavigate();
  const company = useCompanyStore((state) => state.currentCompany);
  const [display, setDisplay] = useState(() =>
    loadDimensionsDisplay(DIMENSIONS_STORAGE_KEY, DEFAULT_DISPLAY)
  );
  const [dimensionsOpen, setDimensionsOpen] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<EnterpriseFilterCondition[]>([]);
  const query = useQuery({
    queryKey: ['inventory', 'on-hand-list', company],
    queryFn: ({ signal }) =>
      inventOnHandApi.onHandList(
        {
          dimensions: Object.keys(ON_HAND_DIMENSIONS),
          closedTransactions: true,
        },
        signal
      ),
  });
  const rows = useMemo(() => query.data ?? [], [query.data]);

  const label = (key: string, fallback: string) => t(`inventOnHand.${key}`, fallback);
  const columns = useMemo<ColumnDef<InventOnHandListRow>[]>(() => {
    const quantity = (
      field: keyof InventOnHandListRow & string,
      text: string,
      width = 105
    ): ColumnDef<InventOnHandListRow> => ({
      field,
      headerName: text,
      width,
      type: 'number',
      align: 'right',
      // D365 leaves a zero quantity blank on the on-hand list.
      renderCell: ({ row }) =>
        Number(row[field])
          ? Number(row[field]).toLocaleString(currentLanguage.code, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })
          : '',
    });
    const dimensionLabels: Record<InventDisplayDimension, string> = {
      site: t('inventTrans.fields.site', 'Site'),
      warehouse: t('inventTrans.fields.warehouse', 'Warehouse'),
      location: label('location', 'Location'),
      batch: t('inventTrans.fields.batchNumber', 'Batch number'),
      serial: t('inventTrans.fields.serialNumber', 'Serial number'),
      status: label('inventoryStatus', 'Inventory status'),
      licensePlate: label('licensePlate', 'License plate'),
    };
    return [
      {
        field: 'itemNumber',
        preview: { entity: 'releasedProduct' },
        headerName: t('inventTrans.fields.itemNumber', 'Item number'),
        width: 100,
        pinned: 'left',
        getDetailHref: (row) =>
          PRODUCT_INFORMATION_ROUTE_PATHS.releasedProductDetails(row.itemNumber),
      },
      {
        field: 'productName',
        headerName: t('product.fields.productName', 'Product name'),
        width: 138,
      },
      { field: 'searchName', headerName: label('searchName', 'Search name'), width: 100 },
      ...DIMENSION_COLUMNS.filter(([dimension]) => display.dimensions.includes(dimension)).map(
        ([dimension, field]): ColumnDef<InventOnHandListRow> => ({
          field,
          headerName: dimensionLabels[dimension],
          width: 100,
          getDetailHref:
            dimension === 'warehouse'
              ? () => INVENTORY_ROUTE_PATHS.WAREHOUSES
              : dimension === 'site'
                ? () => INVENTORY_ROUTE_PATHS.SITES
                : undefined,
        })
      ),
      quantity('physicalInventory', label('physicalInventory', 'Physical inventory'), 63),
      quantity('physicalReserved', label('physicalReserved', 'Physical reserved'), 63),
      quantity('availablePhysical', label('availablePhysical', 'Available physical'), 63),
      quantity('orderedInTotal', label('orderedInTotal', 'Ordered in total'), 86),
      quantity('onOrder', label('onOrder', 'On order'), 37),
      quantity('orderedReserved', label('orderedReserved', 'Ordered reserved'), 63),
      quantity(
        'availableForReservation',
        label('availableForReservation', 'Available for reservation'),
        72
      ),
      quantity('totalAvailable', label('totalAvailable', 'Total available'), 54),
      { field: 'inventoryUnit', headerName: label('inventoryUnit', 'Inventory unit'), width: 63 },
      {
        field: 'productIdentification',
        headerName: label('productIdentification', 'Product identification'),
        width: 150,
      },
    ];
    // label only reads t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLanguage.code, display.dimensions, t]);

  const filterFields: Array<{ field: keyof InventOnHandListRow & string; label: string }> = [
    { field: 'itemNumber', label: t('inventTrans.fields.itemNumber', 'Item number') },
    { field: 'site', label: t('inventTrans.fields.site', 'Site') },
    { field: 'warehouse', label: t('inventTrans.fields.warehouse', 'Warehouse') },
    { field: 'serialNumber', label: t('inventTrans.fields.serialNumber', 'Serial number') },
    { field: 'batchNumber', label: t('inventTrans.fields.batchNumber', 'Batch number') },
    { field: 'searchName', label: label('searchName', 'Search name') },
  ];
  const config: EnterpriseListConfig<InventOnHandListRow> = {
    readOnly: true,
    titleIsView: true,
    initialSelection: 'none',
    onAdvancedFiltersChange: setAppliedFilters,
    transformFilteredRows: (rows) => aggregateInventOnHandRows(rows, display),
    showSearchCommand: true,
    contextLabel: label('listTitle', 'On-hand'),
    locale: currentLanguage.code,
    searchFields: [
      { field: 'itemNumber', label: t('inventTrans.fields.itemNumber', 'Item number') },
      { field: 'productName', label: t('product.fields.productName', 'Product name') },
      { field: 'searchName', label: label('searchName', 'Search name') },
    ],
    getCommands: (row) => [
      {
        id: 'transactions',
        label: label('commands.transactions', 'Transactions'),
        requiresSelection: true,
        disabled: !row,
        onClick: () =>
          row &&
          navigate(
            `${INVENTORY_ROUTE_PATHS.TRANSACTIONS}?${new URLSearchParams({
              itemId: row.itemNumber,
              inventoryFilters: JSON.stringify(
                appliedFilters.filter((condition) =>
                  ['site', 'warehouse', 'batchNumber', 'serialNumber'].includes(condition.field)
                )
              ),
              ...Object.fromEntries(
                ['site', 'warehouse', 'batchNumber', 'serialNumber']
                  .filter((field) => row[field as keyof InventOnHandListRow])
                  .map((field) => [field, String(row[field as keyof InventOnHandListRow])])
              ),
            })}`
          ),
      },
      {
        id: 'warehouseTransactions',
        label: label('commands.warehouseTransactions', 'Warehouse transactions'),
        disabled: true,
      },
      {
        id: 'intercompanyOnHand',
        label: label('commands.intercompanyOnHand', 'Intercompany on-hand'),
        disabled: true,
      },
      {
        id: 'quantityAdjustment',
        label: label('commands.quantityAdjustment', 'Quantity adjustment'),
        disabled: true,
      },
      {
        id: 'releasedProduct',
        label: label('commands.releasedProductDetails', 'Released product details'),
        requiresSelection: true,
        disabled: !row,
        onClick: () =>
          row && navigate(PRODUCT_INFORMATION_ROUTE_PATHS.releasedProductDetails(row.itemNumber)),
      },
      {
        id: 'dimensions',
        label: label('commands.dimensions', 'Dimensions'),
        onClick: () => setDimensionsOpen(true),
      },
      {
        id: 'view',
        label: label('commands.view', 'View'),
        groups: [
          {
            id: 'view',
            label: label('commands.view', 'View'),
            actions: [
              {
                id: 'countingHistory',
                label: label('commands.countingHistory', 'Counting history'),
                onClick: () => navigate(INVENTORY_ROUTE_PATHS.COUNTING_JOURNALS),
              },
              {
                id: 'consolidatedOnHand',
                label: label('commands.consolidatedOnHand', 'Consolidated on-hand'),
                disabled: true,
              },
            ],
          },
        ],
      },
      {
        id: 'batchTracking',
        label: label('commands.batchTracking', 'Batch tracking'),
        disabled: true,
      },
      // D365 Inspect and Related information open quality and planning inquiries outside basic inventory.
      { id: 'inspect', label: label('commands.inspect', 'Inspect'), disabled: true },
      {
        id: 'relatedInformation',
        label: label('commands.relatedInformation', 'Related information'),
        disabled: true,
      },
    ],
    advancedFilter: {
      fields: filterFields,
      defaultConditions: filterFields.map(({ field }) => ({ field, operator: 'startsWith' })),
    },
    advancedFilterOpenOnLoad: true,
  };

  return (
    <SimpleListPage
      title={label('listTitle', 'On-hand')}
      enterpriseConfig={config}
      dataSource={{ type: 'controlled', rows, refresh: () => void query.refetch() }}
      columns={columns}
      loading={query.isLoading}
      error={errorMessageOrNull(query.error)}
      onRetry={() => query.refetch()}
      dataGridProps={{
        storageKey: `inventory.on-hand-list.${display.dimensions.join('-') || 'item'}`,
      }}
      dialogs={
        <InventDimensionsDisplayDialog
          open={dimensionsOpen}
          value={display}
          storageKey={DIMENSIONS_STORAGE_KEY}
          showTransactions
          onClose={() => setDimensionsOpen(false)}
          onApply={(next) => {
            setDisplay(next);
            setDimensionsOpen(false);
          }}
        />
      }
    />
  );
}
