import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ListDetailsListGridPage } from '@patterns/list-details-listgrid/ListDetailsListGridPage';
import type {
  DetailValue,
  DetailValues,
  EnterpriseListDetailsConfig,
} from '@patterns/list-details/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { crudPermissions } from '@core/permissions/crudPermissions';
import { taxItemGroupApi } from '@modules/finance/tax/api/taxItemGroupApi';
import { TAX_ROUTE_PATHS } from '@modules/finance/tax/routes/taxRoutePaths';
import { inventItemGroupApi, type InventItemGroupRecord } from '../api/inventItemGroupApi';
import {
  InventItemGroupPostingGrid,
  type PostingRowDefinition,
} from '../components/InventItemGroupPostingGrid';

const emptyGroup = (): InventItemGroupRecord => ({
  id: `new-${crypto.randomUUID()}`,
  itemGroupId: '',
  name: '',
  taxItemGroupIdSales: '',
  taxItemGroupIdPurch: '',
  postings: [],
});
const text = (value: DetailValue): string => String(value ?? '');

const salesRows: PostingRowDefinition[] = [
  { accountType: 19, label: 'Cost of units, delivered' },
  { accountType: 20, label: 'Cost of goods sold, delivered' },
  { accountType: 21, label: 'Cost of units, invoiced' },
  { accountType: 22, label: 'Cost of goods sold, invoiced' },
  { accountType: 23, label: 'Revenue' },
  { accountType: 24, label: 'Discount' },
];
const purchaseRows: PostingRowDefinition[] = [
  { accountType: 0, label: 'Cost of purchased materials received' },
  { accountType: 1, label: 'Purchase expenditure, un-invoiced' },
  { accountType: 2, label: 'Cost of purchased materials invoiced' },
  { accountType: 3, label: 'Purchase expenditure for product' },
  { accountType: 4, label: 'Discount' },
  { accountType: 27, label: 'Fixed receipt price profit' },
  { accountType: 28, label: 'Fixed receipt price loss' },
  { accountType: 39, label: 'Purchase price variance' },
  { accountType: 48, label: 'Fixed asset receipt', readOnly: true },
  { accountType: 58, label: 'Prepayment' },
  { accountType: 59, label: 'Purchase expenditure for expense' },
];
const inventoryRows: PostingRowDefinition[] = [
  // D365 order of the Inventory FastTab (InventStdProfit / InventStdLoss first).
  { accountType: 5, label: 'Fixed receipt price profit' },
  { accountType: 6, label: 'Fixed receipt price loss' },
  { accountType: 7, label: 'Inventory issue' },
  { accountType: 8, label: 'Inventory expenditure, loss' },
  { accountType: 9, label: 'Inventory receipt' },
  { accountType: 10, label: 'Inventory expenditure, profit' },
  { accountType: 38, label: 'Inventory cost revaluation', readOnly: true },
  { accountType: 41, label: 'Inter-unit payable', readOnly: true },
  { accountType: 42, label: 'Inter-unit receivable', readOnly: true },
  { accountType: 43, label: 'Cost change variance', readOnly: true },
  { accountType: 47, label: 'Inventory rounding variance', readOnly: true },
];

export function InventItemGroupPage(): React.ReactElement {
  const { t } = useAppTranslation();
  const accounts = useQuery({
    queryKey: ['inventory-item-group-ledger-accounts'],
    queryFn: ({ signal }) => inventItemGroupApi.ledgerAccounts(signal),
    staleTime: 300000,
  });
  const itemTaxGroups = useQuery({
    queryKey: ['tax-item-groups'],
    queryFn: ({ signal }) => taxItemGroupApi.list(signal),
    staleTime: 300000,
  });
  const taxItemGroupField = (name: 'taxItemGroupIdPurch' | 'taxItemGroupIdSales') => ({
    name,
    label: t('inventItemGroup.fields.taxItemGroup', 'Item sales tax group'),
    type: 'select' as const,
    masterRoute: TAX_ROUTE_PATHS.TAX_ITEM_GROUPS,
    options: [
      { value: '', label: '' },
      ...(itemTaxGroups.data ?? []).map((group) => ({
        value: group.taxItemGroup,
        label: group.taxItemGroup,
      })),
    ],
  });
  const config = useMemo<EnterpriseListDetailsConfig<InventItemGroupRecord>>(
    () => ({
      recordTableName: 'InventItemGroup',
      dataSource: {
        type: 'remote',
        key: 'inventory-item-groups',
        load: inventItemGroupApi.list,
        create: inventItemGroupApi.create,
        update: inventItemGroupApi.update,
        delete: inventItemGroupApi.delete,
      },
      createRecord: emptyGroup,
      getPrimaryText: (record) => record.itemGroupId,
      getSecondaryText: (record) => record.name,
      matchesSearch: (record, query) =>
        `${record.itemGroupId} ${record.name}`
          .toLocaleLowerCase()
          .includes(query.trim().toLocaleLowerCase()),
      getValues: (record): DetailValues => ({
        forecastAllocationKey: '',
        taxItemGroupIdPurch: record.taxItemGroupIdPurch,
        taxItemGroupIdSales: record.taxItemGroupIdSales,
      }),
      setValues: (record, values) => ({
        ...record,
        taxItemGroupIdPurch: text(values.taxItemGroupIdPurch),
        taxItemGroupIdSales: text(values.taxItemGroupIdSales),
      }),
      headerFields: [
        {
          id: 'itemGroupId',
          label: t('inventItemGroup.fields.id', 'Item group'),
          width: 180,
          getValue: (record) => record.itemGroupId,
          setValue: (record, value) => ({ ...record, itemGroupId: text(value) }),
        },
        {
          id: 'name',
          label: t('inventItemGroup.fields.name', 'Name'),
          width: 180,
          getValue: (record) => record.name,
          setValue: (record, value) => ({ ...record, name: text(value) }),
        },
      ],
      sections: ({ record, editing, onRecordChange }) => [
        {
          id: 'sales-order',
          title: t('inventItemGroup.sections.sales', 'Sales order'),
          defaultExpanded: true,
          detailsPadding: '8px 12px',
          content: (
            <InventItemGroupPostingGrid
              record={record}
              editing={editing}
              rows={salesRows}
              ledgerAccounts={accounts.data ?? []}
              storageKey="inventory.item-groups.sales"
              onRecordChange={onRecordChange}
            />
          ),
        },
        {
          id: 'purchase-order',
          title: t('inventItemGroup.sections.purchase', 'Purchase order'),
          defaultExpanded: true,
          detailsPadding: '8px 12px',
          content: (
            <InventItemGroupPostingGrid
              record={record}
              editing={editing}
              rows={purchaseRows}
              ledgerAccounts={accounts.data ?? []}
              storageKey="inventory.item-groups.purchase"
              onRecordChange={onRecordChange}
            />
          ),
        },
        {
          id: 'inventory',
          title: t('inventItemGroup.sections.inventory', 'Inventory'),
          defaultExpanded: true,
          detailsPadding: '8px 12px',
          content: (
            <InventItemGroupPostingGrid
              record={record}
              editing={editing}
              rows={inventoryRows}
              ledgerAccounts={accounts.data ?? []}
              storageKey="inventory.item-groups.inventory"
              onRecordChange={onRecordChange}
            />
          ),
        },
        {
          id: 'production',
          title: t('inventItemGroup.sections.production', 'Production'),
          defaultExpanded: false,
          content: t(
            'inventItemGroup.notes.production',
            'Production postings are outside the basic inventory scope.'
          ),
        },
        {
          id: 'setup',
          title: t('inventItemGroup.sections.setup', 'Setup'),
          defaultExpanded: true,
          groups: [
            {
              id: 'forecast',
              title: t('inventItemGroup.groups.forecast', 'Forecast'),
              fields: [
                {
                  name: 'forecastAllocationKey',
                  label: t(
                    'inventItemGroup.fields.forecastAllocationKey',
                    'Default item allocation key'
                  ),
                  type: 'text',
                  // Demand forecasting is outside the basic inventory scope.
                  disabled: true,
                },
              ],
            },
            {
              id: 'purchaseTax',
              title: t('inventItemGroup.groups.purchaseTax', 'Purchase tax'),
              fields: [taxItemGroupField('taxItemGroupIdPurch')],
            },
            {
              id: 'salesTax',
              title: t('inventItemGroup.groups.salesTax', 'Sales tax'),
              fields: [taxItemGroupField('taxItemGroupIdSales')],
            },
          ],
        },
      ],
      permissions: crudPermissions('INVENTORY_TRANSACTION'),
      validate: (record) => ({
        ...(!record.itemGroupId.trim()
          ? {
              itemGroupId: t('validation.required', {
                field: t('inventItemGroup.fields.id', 'Item group'),
              }),
            }
          : {}),
        ...(!record.name.trim()
          ? { name: t('validation.required', { field: t('inventItemGroup.fields.name', 'Name') }) }
          : {}),
      }),
      presentation: {
        mode: 'list',
        listWidth: 232,
        listMinWidth: 200,
        listMaxWidth: 360,
        listResizable: true,
        recordHeaderMinHeight: 96,
      },
    }),
    // taxItemGroupField only reads itemTaxGroups.data and t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [accounts.data, itemTaxGroups.data, t]
  );
  return (
    <ListDetailsListGridPage title={t('inventItemGroup.title', 'Item groups')} config={config} />
  );
}
