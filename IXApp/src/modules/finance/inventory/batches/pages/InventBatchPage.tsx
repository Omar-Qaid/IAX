import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type {
  DetailSectionConfig,
  DetailValues,
  EnterpriseListDetailsConfig,
} from '@patterns/list-details/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { crudPermissions } from '@core/permissions/crudPermissions';
import { ReleasedProductLookupField } from '@modules/Shared/components/released-product-lookup';
import { PRODUCT_INFORMATION_ROUTE_PATHS } from '@modules/finance/product-information/routes/productInformationRoutePaths';
import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';
import { inventBatchApi, type InventBatchRecord } from '../api/inventBatchApi';

const emptyBatch = (): InventBatchRecord => ({
  id: `new-${crypto.randomUUID()}`,
  recId: 0,
  inventBatchId: '',
  itemId: '',
  prodDate: null,
  expDate: null,
});

/**
 * D365 batch properties that basic inventory does not store (batch dispositions, shelf life and
 * vendor batch details). They show read-only with the D365 defaults and are never saved.
 */
const unstoredDefaults: DetailValues = {
  shelfAdviceDate: '',
  bestBeforeDate: '',
  lastTestedDate: '',
  pdsDispositionCode: '',
  pdsDispositionStatus: '',
  description: '',
  pdsVendBatchDate: '',
  pdsUseVendBatchDate: false,
  pdsVendExpiryDate: '',
  pdsUseVendBatchExp: false,
  pdsCountryOfOrigin1: '',
  pdsCountryOfOrigin2: '',
  pdsVendBatchId: '',
};

/** D365 Inventory management > Inquiries and reports > Tracking dimensions > Batches (InventBatch). */
export function InventBatchPage(): React.ReactElement {
  const { t } = useAppTranslation();
  const navigate = useNavigate();
  const label = (key: string, fallback: string) => t(`inventBatch.fields.${key}`, fallback);
  const config = useMemo<EnterpriseListDetailsConfig<InventBatchRecord>>(
    () => {
      const unstored = (name: string, fallback: string, type?: 'date' | 'boolean') => ({
        name,
        label: label(name, fallback),
        type,
        disabled: true,
      });
      const filtered = (path: string, batch: InventBatchRecord) =>
        `${path}?${new URLSearchParams({ itemId: batch.itemId, batchNumber: batch.inventBatchId })}`;
      return {
        recordTableName: 'InventBatch',
        dataSource: {
          type: 'remote',
          key: 'inventory-batches',
          load: inventBatchApi.list,
          create: inventBatchApi.create,
          update: inventBatchApi.update,
          delete: inventBatchApi.delete,
        },
        createRecord: emptyBatch,
        getPrimaryText: (batch) => batch.inventBatchId,
        getSecondaryText: (batch) => batch.itemId,
        matchesSearch: (batch, query) =>
          `${batch.inventBatchId} ${batch.itemId}`.toLowerCase().includes(query.toLowerCase()),
        getValues: (batch): DetailValues => ({
          ...unstoredDefaults,
          prodDate: batch.prodDate?.slice(0, 10) ?? '',
          expDate: batch.expDate?.slice(0, 10) ?? '',
        }),
        setValues: (batch, values) => ({
          ...batch,
          prodDate: values.prodDate ? String(values.prodDate) : null,
          expDate: values.expDate ? String(values.expDate) : null,
        }),
        // Batch number and item number identify the batch: they are entered on a new batch only.
        headerFields: [
          {
            id: 'inventBatchId',
            label: label('batchNumber', 'Batch number'),
            getValue: (x) => x.inventBatchId,
            setValue: (x, value) => ({ ...x, inventBatchId: String(value ?? '') }),
            disabledWhen: (x) => x.recId > 0,
          },
          {
            id: 'itemId',
            label: label('itemNumber', 'Item number'),
            previewEntity: 'releasedProduct',
            getValue: (x) => x.itemId,
            setValue: (x, value) => ({ ...x, itemId: String(value ?? '') }),
            disabledWhen: (x) => x.recId > 0,
            render: ({ value, disabled, onChange }) => (
              <ReleasedProductLookupField
                label={label('itemNumber', 'Item number')}
                value={value ? String(value) : null}
                disabled={disabled}
                onChange={(itemNumber) => onChange(itemNumber ?? '')}
              />
            ),
          },
        ],
        sections: [
          {
            id: 'properties',
            title: t('inventBatch.groups.properties', 'Properties'),
            defaultExpanded: true,
            columns: 7,
            groups: [
              {
                id: 'properties',
                columns: 7,
                fields: [
                  {
                    name: 'prodDate',
                    label: label('prodDate', 'Manufacturing date'),
                    type: 'date',
                  },
                  unstored('shelfAdviceDate', 'Shelf advice date', 'date'),
                  unstored('bestBeforeDate', 'Best before date', 'date'),
                  { name: 'expDate', label: label('expDate', 'Expiration date'), type: 'date' },
                  unstored('lastTestedDate', 'Last tested date', 'date'),
                  unstored('pdsDispositionCode', 'Batch disposition code'),
                  unstored('pdsDispositionStatus', 'Batch disposition status'),
                  { ...unstored('description', 'Text'), multiline: true, rows: 4 },
                ],
              },
            ],
          },
          {
            id: 'vendorBatch',
            title: t('inventBatch.groups.vendorBatch', 'Vendor batch'),
            defaultExpanded: true,
            columns: 7,
            groups: [
              {
                id: 'vendorBatch',
                columns: 7,
                fields: [
                  unstored('pdsVendBatchDate', 'Vendor batch date', 'date'),
                  unstored('pdsUseVendBatchDate', 'Use as manufacturing date', 'boolean'),
                  unstored('pdsVendExpiryDate', 'Vendor expiry date', 'date'),
                  unstored('pdsUseVendBatchExp', 'Use as expiration date', 'boolean'),
                  unstored('pdsCountryOfOrigin1', 'Country/region of Origin 1'),
                  unstored('pdsCountryOfOrigin2', 'Country/region of Origin 2'),
                  unstored('pdsVendBatchId', 'Vendor batch number'),
                ],
              },
            ],
          },
        ] satisfies DetailSectionConfig[],
        // D365 action tabs: View (on-hand and transactions of the batch), Trace and Reset.
        commands: (batch) => [
          {
            id: 'view',
            label: t('inventBatch.commands.view', 'View'),
            groups: [
              {
                id: 'inventory',
                label: '',
                actions: [
                  {
                    id: 'onHand',
                    label: t('inventBatch.commands.onHand', 'On-hand'),
                    disabled: !batch?.recId,
                    onClick: () =>
                      batch && navigate(filtered(INVENTORY_ROUTE_PATHS.ON_HAND, batch)),
                  },
                  {
                    id: 'transactions',
                    label: t('inventBatch.commands.transactions', 'Transactions'),
                    disabled: !batch?.recId,
                    onClick: () =>
                      batch && navigate(filtered(INVENTORY_ROUTE_PATHS.TRANSACTIONS, batch)),
                  },
                  {
                    id: 'warehouseTransactions',
                    label: t(
                      'inventBatch.commands.warehouseTransactions',
                      'Warehouse transactions'
                    ),
                    disabled: true,
                  },
                ],
              },
              {
                id: 'view',
                label: t('inventBatch.commands.view', 'View'),
                actions: [
                  {
                    id: 'batchRestriction',
                    label: t('inventBatch.commands.batchRestriction', 'Batch restriction'),
                    disabled: true,
                  },
                  {
                    id: 'batchAttributes',
                    label: t('inventBatch.commands.batchAttributes', 'Inventory batch attributes'),
                    disabled: true,
                  },
                ],
              },
            ],
          },
          { id: 'trace', label: t('inventBatch.commands.trace', 'Trace'), disabled: true },
          { id: 'reset', label: t('inventBatch.commands.reset', 'Reset'), disabled: true },
        ],
        permissions: crudPermissions('INVENTORY_TRANSACTION'),
        validate: (batch) => ({
          ...(!batch.inventBatchId.trim()
            ? {
                inventBatchId: t('validation.required', {
                  field: label('batchNumber', 'Batch number'),
                }),
              }
            : {}),
          ...(!batch.itemId.trim()
            ? { itemId: t('validation.required', { field: label('itemNumber', 'Item number') }) }
            : {}),
          ...(batch.prodDate && batch.expDate && batch.expDate < batch.prodDate
            ? {
                expDate: t(
                  'inventBatch.validation.expiryBeforeProduction',
                  'The expiration date cannot be before the manufacturing date.'
                ),
              }
            : {}),
        }),
        advancedFilter: {
          fieldLabel: label('batchNumber', 'Batch number'),
          getValue: (batch) => batch.inventBatchId,
          matches: (batch, value) =>
            `${batch.inventBatchId} ${batch.itemId}`
              .toLowerCase()
              .includes(value.trim().toLowerCase()),
        },
        presentation: {
          mode: 'grid',
          storageKey: 'inventory.batches',
          columns: [
            {
              field: 'inventBatchId',
              headerName: label('batchNumber', 'Batch number'),
              width: 150,
            },
            {
              field: 'itemId',
              headerName: label('itemNumber', 'Item number'),
              width: 150,
              preview: { entity: 'releasedProduct' },
              getDetailHref: (row) =>
                PRODUCT_INFORMATION_ROUTE_PATHS.releasedProductDetails(row.itemId),
            },
            {
              field: 'prodDate',
              headerName: label('prodDate', 'Manufacturing date'),
              width: 140,
              type: 'date',
            },
            {
              field: 'expDate',
              headerName: label('expDate', 'Expiration date'),
              width: 140,
              type: 'date',
            },
          ],
        },
      };
    },
    // label only reads t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [navigate, t]
  );
  return (
    <ListDetailsPage
      variant="enterprise"
      title={t('inventBatch.title', 'Batches')}
      config={config}
    />
  );
}
