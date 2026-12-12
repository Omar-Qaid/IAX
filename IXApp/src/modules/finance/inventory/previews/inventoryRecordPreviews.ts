import {
  listRecordLoader,
  pagedRecordLoader,
  registerRecordPreview,
} from '@shared/components/record-preview';
import { releasedProductApi } from '@modules/finance/product-information/products/api/releasedProductApi';
import { unitOfMeasureApi } from '../units-of-measure/api/unitOfMeasureApi';
import { inventItemGroupApi } from '../item-groups/api/inventItemGroupApi';
import { inventModelGroupApi } from '../item-groups/api/inventModelGroupApi';
import { storageDimensionGroupApi } from '@modules/finance/product-information/dimension-groups/api/storageDimensionGroupApi';
import { trackingDimensionGroupApi } from '@modules/finance/product-information/dimension-groups/api/trackingDimensionGroupApi';
import { inventJournalNameApi } from '../journal/api/inventJournalNameApi';
import { INVENTORY_ROUTE_PATHS } from '../routes/inventoryRoutePaths';
import { ecoResProductApi } from '@modules/finance/product-information/products/api/ecoResProductApi';
import { wmsLocationApi } from '../warehouses/api/wmsLocationApi';
import { PRODUCT_INFORMATION_ROUTE_PATHS } from '@modules/finance/product-information/routes/productInformationRoutePaths';

/** Record preview entities (D365 hover cards) owned by Inventory. */
export const INVENTORY_RECORD_PREVIEWS = {
  SITE: 'inventSite',
  WAREHOUSE: 'inventLocation',
  RELEASED_PRODUCT: 'releasedProduct',
  UNIT: 'unitOfMeasure',
  ITEM_GROUP: 'inventItemGroup',
  MODEL_GROUP: 'inventModelGroup',
  STORAGE_DIMENSION_GROUP: 'storageDimensionGroup',
  TRACKING_DIMENSION_GROUP: 'trackingDimensionGroup',
  JOURNAL_NAME: 'inventJournalName',
} as const;

registerRecordPreview(INVENTORY_RECORD_PREVIEWS.RELEASED_PRODUCT, {
  masterRoute: PRODUCT_INFORMATION_ROUTE_PATHS.RELEASED_PRODUCTS,
  load: listRecordLoader(releasedProductApi.list, (record) => record.itemNumber),
  fields: [
    {
      labelKey: 'fields.itemNumber',
      defaultLabel: 'Item number',
      value: 'itemNumber',
      lookup: true,
    },
    { labelKey: 'fields.name', defaultLabel: 'Name', value: 'name' },
  ],
});

registerRecordPreview(INVENTORY_RECORD_PREVIEWS.UNIT, {
  masterRoute: INVENTORY_ROUTE_PATHS.UNITS_OF_MEASURE,
  load: listRecordLoader(unitOfMeasureApi.list, (record) => record.symbol),
  fields: [
    { labelKey: 'fields.unit', defaultLabel: 'Unit', value: 'symbol', lookup: true },
    {
      labelKey: 'unitsOfMeasure.decimalPrecision',
      defaultLabel: 'Decimal precision',
      value: 'decimalPrecision',
    },
  ],
});

// Server DTO fields shown by the cards (the paged loader returns raw DTOs).
interface SitePreview {
  siteId: string;
  name: string;
}
interface WarehousePreview {
  inventLocationId: string;
  name: string;
}

registerRecordPreview<SitePreview>(INVENTORY_RECORD_PREVIEWS.SITE, {
  masterRoute: INVENTORY_ROUTE_PATHS.SITES,
  load: pagedRecordLoader('/v1/InventSite', 'SiteId'),
  fromOption: (option) => ({ siteId: option.code, name: option.name ?? '' }),
  fields: [
    { labelKey: 'fields.site', defaultLabel: 'Site', value: 'siteId', lookup: true },
    { labelKey: 'fields.name', defaultLabel: 'Name', value: 'name' },
  ],
});

registerRecordPreview<WarehousePreview>(INVENTORY_RECORD_PREVIEWS.WAREHOUSE, {
  masterRoute: INVENTORY_ROUTE_PATHS.WAREHOUSES,
  load: pagedRecordLoader('/v1/InventLocation', 'InventLocationId'),
  fromOption: (option) => ({ inventLocationId: option.code, name: option.name ?? '' }),
  fields: [
    {
      labelKey: 'fields.warehouse',
      defaultLabel: 'Warehouse',
      value: 'inventLocationId',
      lookup: true,
    },
    { labelKey: 'fields.name', defaultLabel: 'Name', value: 'name' },
  ],
});

registerRecordPreview(INVENTORY_RECORD_PREVIEWS.ITEM_GROUP, {
  masterRoute: INVENTORY_ROUTE_PATHS.ITEM_GROUPS,
  load: listRecordLoader(inventItemGroupApi.list, (record) => record.itemGroupId),
  fields: [
    {
      labelKey: 'fields.itemGroup',
      defaultLabel: 'Item group',
      value: 'itemGroupId',
      lookup: true,
    },
    { labelKey: 'fields.description', defaultLabel: 'Description', value: 'name' },
  ],
});

registerRecordPreview(INVENTORY_RECORD_PREVIEWS.MODEL_GROUP, {
  masterRoute: INVENTORY_ROUTE_PATHS.MODEL_GROUPS,
  load: listRecordLoader(inventModelGroupApi.list, (record) => record.modelGroupId),
  fields: [
    {
      labelKey: 'fields.itemModelGroup',
      defaultLabel: 'Item model group',
      value: 'modelGroupId',
      lookup: true,
    },
    { labelKey: 'fields.description', defaultLabel: 'Description', value: 'name' },
  ],
});

registerRecordPreview(INVENTORY_RECORD_PREVIEWS.STORAGE_DIMENSION_GROUP, {
  masterRoute: PRODUCT_INFORMATION_ROUTE_PATHS.STORAGE_DIMENSION_GROUPS,
  load: listRecordLoader(storageDimensionGroupApi.list, (record) => record.groupId),
  fields: [
    {
      labelKey: 'fields.storageDimensionGroup',
      defaultLabel: 'Storage dimension group',
      value: 'groupId',
      lookup: true,
    },
    { labelKey: 'fields.description', defaultLabel: 'Description', value: 'name' },
  ],
});

registerRecordPreview(INVENTORY_RECORD_PREVIEWS.TRACKING_DIMENSION_GROUP, {
  masterRoute: PRODUCT_INFORMATION_ROUTE_PATHS.TRACKING_DIMENSION_GROUPS,
  load: listRecordLoader(trackingDimensionGroupApi.list, (record) => record.groupId),
  fields: [
    {
      labelKey: 'fields.trackingDimensionGroup',
      defaultLabel: 'Tracking dimension group',
      value: 'groupId',
      lookup: true,
    },
    { labelKey: 'fields.description', defaultLabel: 'Description', value: 'name' },
  ],
});

registerRecordPreview(INVENTORY_RECORD_PREVIEWS.JOURNAL_NAME, {
  masterRoute: INVENTORY_ROUTE_PATHS.JOURNAL_NAMES,
  load: listRecordLoader(inventJournalNameApi.list, (record) => record.journalNameId),
  fields: [
    {
      labelKey: 'fields.journalName',
      defaultLabel: 'Journal name',
      value: 'journalNameId',
      lookup: true,
    },
    { labelKey: 'fields.description', defaultLabel: 'Description', value: 'description' },
  ],
});

registerRecordPreview('ecoResProduct', {
  masterRoute: PRODUCT_INFORMATION_ROUTE_PATHS.PRODUCTS,
  load: listRecordLoader(ecoResProductApi.list, (record) => record.productNumber),
  fields: [
    {
      labelKey: 'fields.productNumber',
      defaultLabel: 'Product number',
      value: 'productNumber',
      lookup: true,
    },
    { labelKey: 'fields.name', defaultLabel: 'Name', value: 'name' },
  ],
});

registerRecordPreview('wmsLocation', {
  masterRoute: INVENTORY_ROUTE_PATHS.INVENTORY_LOCATIONS,
  load: listRecordLoader(wmsLocationApi.list, (record) => record.wmsLocationId),
  fields: [
    { labelKey: 'fields.location', defaultLabel: 'Location', value: 'wmsLocationId', lookup: true },
    { labelKey: 'fields.warehouse', defaultLabel: 'Warehouse', value: 'inventLocationId' },
  ],
});
