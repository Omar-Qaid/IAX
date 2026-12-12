import {
  parseInventoryTransactionFilters,
  matchesInventoryTransactionFilters,
} from '../components/inventoryTransactionFilters';
import { useCompanyStore } from '@core/company/useCompanyStore';
import React, { useEffect, useMemo, useState } from 'react';
import { errorMessageOrNull } from '@core/errors/errorMessage';
import {
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Button,
  Stack,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SimpleListPage, type EnterpriseListConfig } from '@patterns/simple-list/SimpleListPage';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { GENERAL_LEDGER_ROUTE_PATHS } from '@modules/finance/general-ledger/routes/generalLedgerRoutePaths';
import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';
import { inventTransApi, type InventTransRecord } from '../api/inventTransApi';
import { InventSettlementDrawer } from '../components/InventSettlementDrawer';
import { summarizeInventTransRows } from '../components/summarizeInventTransRows';
import {
  InventDimensionsDisplayDialog,
  loadDimensionsDisplay,
  type InventDimensionsDisplay,
  type InventDisplayDimension,
} from '../components/InventDimensionsDisplayDialog';
import { PRODUCT_INFORMATION_ROUTE_PATHS } from '@modules/finance/product-information/routes/productInformationRoutePaths';

type DialogMode = 'details' | 'summary' | null;

const DIMENSIONS_STORAGE_KEY = 'inventory.transactions.dimensions-display';
/** D365 shows site, warehouse and batch number on Inventory transactions by default. */
const DEFAULT_DISPLAY: InventDimensionsDisplay = { dimensions: ['site', 'warehouse', 'batch'] };
const DIMENSION_COLUMNS: Array<[InventDisplayDimension, keyof InventTransRecord & string]> = [
  ['site', 'site'],
  ['warehouse', 'warehouse'],
  ['batch', 'batchNumber'],
  ['serial', 'serialNumber'],
];

/** D365 Inventory management > Inquiries and reports > Transactions (InventTransListPage). */
export function InventTransPage(): React.ReactElement {
  const { t, currentLanguage } = useAppTranslation();
  const navigate = useNavigate();
  const company = useCompanyStore((state) => state.currentCompany);
  const [searchParams] = useSearchParams();
  const itemIdFilter = searchParams.get('itemId')?.trim() ?? '';
  const carriedFilters = searchParams.get('inventoryFilters') ?? '[]';
  const salesIdFilter = searchParams.get('salesId')?.trim() ?? '';
  const dimensionFilters = ['site', 'warehouse', 'batchNumber', 'serialNumber'].map(
    (field) => [field, searchParams.get(field) ?? ''] as const
  );
  const dimensionScope = JSON.stringify(dimensionFilters);
  const [selected, setSelected] = useState<InventTransRecord | null>(null);
  const [dialogMode, setDialogMode] = useState<DialogMode>(null);
  const [settlementsOpen, setSettlementsOpen] = useState(false);
  const [display, setDisplay] = useState(() =>
    loadDimensionsDisplay(DIMENSIONS_STORAGE_KEY, DEFAULT_DISPLAY)
  );
  const [dimensionsOpen, setDimensionsOpen] = useState(false);
  const query = useQuery({
    queryKey: ['inventory', 'transactions', company],
    queryFn: ({ signal }) => inventTransApi.list(signal),
  });

  const rows = useMemo(
    () =>
      (query.data ?? []).filter(
        (row) =>
          matchesInventoryTransactionFilters(
            row,
            parseInventoryTransactionFilters(carriedFilters),
            currentLanguage.code
          ) &&
          (!itemIdFilter || row.itemNumber === itemIdFilter) &&
          (!salesIdFilter || row.referenceNumber === salesIdFilter) &&
          (JSON.parse(dimensionScope) as [keyof InventTransRecord, string][]).every(
            ([field, value]) => !value || row[field] === value
          )
      ),
    [itemIdFilter, query.data, salesIdFilter, dimensionScope, carriedFilters, currentLanguage.code]
  );

  useEffect(() => {
    setSelected((current) => rows.find((row) => row.id === current?.id) ?? rows[0] ?? null);
  }, [rows]);

  const columns = useMemo<ColumnDef<InventTransRecord>[]>(() => {
    const dimensionLabels: Partial<Record<InventDisplayDimension, string>> = {
      site: t('inventTrans.fields.site', 'Site'),
      warehouse: t('inventTrans.fields.warehouse', 'Warehouse'),
      batch: t('inventTrans.fields.batchNumber', 'Batch number'),
      serial: t('inventTrans.fields.serialNumber', 'Serial number'),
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
        field: 'physicalDate',
        headerName: t('inventTrans.fields.physicalDate', 'Physical date'),
        width: 100,
        type: 'date',
      },
      {
        field: 'financialDate',
        headerName: t('inventTrans.fields.financialDate', 'Financial date'),
        width: 100,
        type: 'date',
      },
      {
        field: 'reference',
        headerName: t('inventTrans.fields.reference', 'Reference'),
        width: 138,
      },
      {
        field: 'referenceNumber',
        headerName: t('inventTrans.fields.number', 'Number'),
        width: 63,
      },
      {
        field: 'receiptStatus',
        headerName: t('inventTrans.fields.receipt', 'Receipt'),
        width: 138,
      },
      { field: 'issueStatus', headerName: t('inventTrans.fields.issue', 'Issue'), width: 138 },
      {
        field: 'quantity',
        headerName: t('inventTrans.fields.quantity', 'Quantity'),
        width: 63,
        type: 'number',
        align: 'right',
      },
      { field: 'unit', headerName: t('inventTrans.fields.unit', 'Unit'), width: 72 },
      {
        field: 'costAmount',
        headerName: t('inventTrans.fields.costAmount', 'Cost amount'),
        width: 63,
        type: 'number',
        align: 'right',
        // D365 leaves the cost blank until the transaction carries one.
        renderCell: ({ row }) =>
          row.costAmount
            ? row.costAmount.toLocaleString(currentLanguage.code, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })
            : '',
      },
      ...DIMENSION_COLUMNS.filter(([dimension]) => display.dimensions.includes(dimension)).map(
        ([dimension, field]): ColumnDef<InventTransRecord> => ({
          field,
          headerName: dimensionLabels[dimension] ?? dimension,
          width: 100,
        })
      ),
    ];
  }, [currentLanguage.code, display.dimensions, t]);

  const filterFields: Array<{ field: keyof InventTransRecord & string; label: string }> = [
    { field: 'itemNumber', label: t('inventTrans.fields.itemNumber', 'Item number') },
    { field: 'reference', label: t('inventTrans.fields.reference', 'Reference') },
    { field: 'referenceNumber', label: t('inventTrans.fields.number', 'Number') },
    { field: 'site', label: t('inventTrans.fields.site', 'Site') },
    { field: 'warehouse', label: t('inventTrans.fields.warehouse', 'Warehouse') },
    { field: 'serialNumber', label: t('inventTrans.fields.serialNumber', 'Serial number') },
    { field: 'batchNumber', label: t('inventTrans.fields.batchNumber', 'Batch number') },
  ];
  const config: EnterpriseListConfig<InventTransRecord> = {
    readOnly: true,
    backCommand: { label: t('actions.back'), onClick: () => navigate(-1) },
    titleIsView: true,
    showSearchCommand: true,
    recordTableName: 'InventTrans',
    getAuditRecordId: (row) => row.recId,
    contextLabel: t('pages.inventTrans.title', 'Inventory transactions'),
    searchFields: [
      { field: 'itemNumber', label: t('inventTrans.fields.itemNumber', 'Item number') },
      { field: 'referenceNumber', label: t('inventTrans.fields.number', 'Number') },
      { field: 'inventTransId', label: t('inventTrans.fields.transactionId', 'Lot ID') },
    ],
    locale: currentLanguage.code,
    commands: [
      {
        id: 'details',
        label: t('inventTrans.actions.details', 'Transaction details'),
        disabled: !selected,
        onClick: () => setDialogMode('details'),
      },
      {
        id: 'dimensions',
        label: t('inventTrans.actions.dimensions', 'Display dimensions'),
        onClick: () => setDimensionsOpen(true),
      },
      {
        id: 'summation',
        label: t('inventTrans.actions.summation', 'Summation'),
        disabled: rows.length === 0,
        onClick: () => setDialogMode('summary'),
      },
      { id: 'split', label: t('inventTrans.actions.split', 'Split'), disabled: true },
      {
        id: 'archived',
        label: t('inventTrans.actions.archived', 'Archived transactions'),
        disabled: true,
      },
      {
        id: 'inventory',
        label: t('inventTrans.actions.inventory', 'Inventory'),
        groups: [
          {
            id: 'inventory',
            label: t('inventTrans.actions.inventory', 'Inventory'),
            actions: [
              {
                id: 'onHand',
                label: t('inventTrans.actions.onHand', 'On-hand'),
                disabled: !selected,
                onClick: () => navigate(INVENTORY_ROUTE_PATHS.ON_HAND),
              },
              {
                id: 'settlement',
                label: t('inventTrans.actions.settlement', 'Settlement'),
                disabled: !selected,
                onClick: () => setSettlementsOpen(true),
              },
            ],
          },
        ],
      },
      {
        id: 'ledger',
        label: t('inventTrans.actions.ledger', 'Ledger'),
        // D365 Ledger tab: the general ledger vouchers of the physical and financial update.
        groups: [
          {
            id: 'ledger',
            label: t('inventTrans.actions.ledger', 'Ledger'),
            actions: (
              [
                ['physicalVoucher', 'Physical voucher', selected?.physicalVoucher],
                ['financialVoucher', 'Financial voucher', selected?.voucher],
              ] as const
            ).map(([id, fallback, voucher]) => ({
              id,
              label: t(`inventTrans.actions.${id}`, fallback),
              disabled: !voucher,
              onClick: () =>
                voucher &&
                navigate(
                  `${GENERAL_LEDGER_ROUTE_PATHS.VOUCHER_TRANSACTIONS}?${new URLSearchParams({ voucher })}`
                ),
            })),
          },
        ],
      },
    ],
    advancedFilter: {
      fields: filterFields,
      // D365 pre-fills the filter pane; Reference is matched exactly, the rest by prefix.
      defaultConditions: filterFields.map(({ field }) => ({
        field,
        operator: field === 'reference' ? 'equals' : 'startsWith',
      })),
    },
    advancedFilterOpenOnLoad: true,
  };

  return (
    <SimpleListPage
      title={t('pages.inventTrans.title', 'Inventory transactions')}
      enterpriseConfig={config}
      dataSource={{ type: 'controlled', rows, refresh: () => void query.refetch() }}
      columns={columns}
      loading={query.isLoading}
      error={errorMessageOrNull(query.error)}
      onRetry={() => query.refetch()}
      dataGridProps={{
        storageKey: `inventory.transactions.${display.dimensions.join('-') || 'item'}`,
        onRowClick: setSelected,
        onSelectionChange: (ids) => setSelected(rows.find((row) => ids.includes(row.id)) ?? null),
      }}
      dialogs={
        <>
          <InventSettlementDrawer
            scope={settlementsOpen && selected ? { transRecId: selected.recId } : null}
            caption={selected ? `${selected.itemNumber} : ${selected.inventTransId}` : ''}
            onClose={() => setSettlementsOpen(false)}
          />
          <InventTransDialog
            mode={dialogMode}
            selected={selected}
            rows={rows}
            onClose={() => setDialogMode(null)}
          />
          <InventDimensionsDisplayDialog
            open={dimensionsOpen}
            value={display}
            storageKey={DIMENSIONS_STORAGE_KEY}
            available={DIMENSION_COLUMNS.map(([dimension]) => dimension)}
            onClose={() => setDimensionsOpen(false)}
            onApply={(next) => {
              setDisplay(next);
              setDimensionsOpen(false);
            }}
          />
        </>
      }
    />
  );
}

function InventTransDialog({
  mode,
  selected,
  rows,
  onClose,
}: {
  mode: DialogMode;
  selected: InventTransRecord | null;
  rows: InventTransRecord[];
  onClose: () => void;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const summary = useMemo(() => summarizeInventTransRows(rows), [rows]);
  const values =
    mode === 'details' && selected
      ? [
          [t('inventTrans.fields.transactionId'), selected.inventTransId],
          [t('inventTrans.fields.reference'), selected.reference],
          [t('inventTrans.fields.site'), selected.site],
          [t('inventTrans.fields.warehouse'), selected.warehouse],
          [t('inventTrans.fields.batchNumber'), selected.batchNumber],
          [t('inventTrans.fields.serialNumber'), selected.serialNumber],
          [t('inventTrans.fields.number'), selected.referenceNumber],
          [t('inventTrans.fields.expectedDate'), selected.expectedDate ?? ''],
          [t('inventTrans.fields.voucher'), selected.voucher],
          [t('inventTrans.fields.physicalVoucher'), selected.physicalVoucher],
          [
            t('inventTrans.fields.physicalCostAmount'),
            selected.physicalCostAmount.toLocaleString(),
          ],
          [t('inventTrans.fields.postedCostAmount'), selected.postedCostAmount.toLocaleString()],
          [
            t('inventTrans.fields.costAdjustmentAmount'),
            selected.costAdjustmentAmount.toLocaleString(),
          ],
          [t('fields.currency'), selected.currencyCode],
        ]
      : [
          [t('inventTrans.summary.transactions'), String(rows.length)],
          [t('inventTrans.summary.receipts'), String(summary.receipts)],
          [t('inventTrans.summary.issues'), String(summary.issues)],
          [
            t('inventTrans.fields.quantity'),
            summary.quantity === null
              ? t('inventTrans.summary.multipleItems', 'Multiple items')
              : summary.quantity.toLocaleString(),
          ],
          [
            t('inventTrans.fields.costAmount'),
            summary.costAmount === null
              ? t('inventTrans.summary.multipleCurrencies', 'Multiple currencies')
              : summary.costAmount.toLocaleString(),
          ],
        ];
  const title =
    mode === 'summary'
      ? t('inventTrans.actions.summation', 'Summation')
      : t('inventTrans.actions.details', 'Transaction details');

  return (
    <Dialog open={mode !== null} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={1.25}>
          {values.map(([label, value]) => (
            <Box
              key={label}
              sx={{ display: 'grid', gridTemplateColumns: 'minmax(150px, 40%) 1fr', gap: 2 }}
            >
              <Typography color="text.secondary" variant="body2">
                {label}
              </Typography>
              <Typography variant="body2">{value || '—'}</Typography>
            </Box>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('actions.close', 'Close')}</Button>
      </DialogActions>
    </Dialog>
  );
}
