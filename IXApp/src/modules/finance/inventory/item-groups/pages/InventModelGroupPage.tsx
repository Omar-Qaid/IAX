import React, { useMemo } from 'react';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type {
  DetailValue,
  DetailValues,
  EnterpriseListDetailsConfig,
} from '@patterns/list-details/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { inventModelGroupApi, type InventModelGroupRecord } from '../api/inventModelGroupApi';

const bool = (value: DetailValue | undefined): boolean => value === true;
const num = (value: DetailValue | undefined): number => Number(value) || 0;
const str = (value: DetailValue | undefined): string => String(value ?? '');
const option = (value: number, label: string) => ({ value: String(value), label });

/** The inventory models the API's cost settlement supports (InventModelGroupService.SettledModels). */
const SETTLED_MODELS = [0, 1, 3, 4];

/** Mirrors the API validation, so an unsupported setup is refused before Save. */
const basicSetupError = (x: InventModelGroupRecord): string | null => {
  if (!SETTLED_MODELS.includes(x.inventModel))
    return 'The basic inventory release settles FIFO, LIFO, Weighted average and Weighted avg. date only.';
  if (!x.stockedProduct) return 'The basic inventory model group must contain stocked products.';
  if (x.inclPhysicalValueInCost && x.inventModel !== 3)
    return 'Include physical value is supported for weighted average only.';
  const advanced =
    x.standardCost ||
    x.mandatoryWmsOrder ||
    x.quarantineControl ||
    x.pdsCheck ||
    x.includePhysicalValueForAverage ||
    x.itemProdReservationActive ||
    x.itemProdReservation !== 0 ||
    x.reserveByDate ||
    x.reserveReversed ||
    x.mcrReservation !== 0 ||
    x.pdsDispositionCode.trim() !== '' ||
    x.pdsConsReq ||
    x.pdsReqVendBatchDetail ||
    x.pdsSameLot ||
    x.pdsVendorCheckItem !== 0 ||
    x.pdsPickCriteria !== 0 ||
    x.pickingListBatchExpirationDateValidationRule !== 0;
  return advanced ? 'Advanced inventory policies are not supported in the basic release.' : null;
};

/** D365 lays these fast tabs out in fixed-width columns of titled groups. */
const SECTION_COLUMNS = 'repeat(5, minmax(170px, 225px))';

const emptyGroup = (): InventModelGroupRecord => ({
  id: `new-${crypto.randomUUID()}`,
  modelGroupId: '',
  name: '',
  inventModel: 0,
  stockedProduct: true,
  postOnHandPhysical: false,
  postOnHandFinancial: true,
  postPhysicalRevenue: false,
  postPhysicalPurchase: false,
  standardCost: false,
  mandatoryRegister: false,
  mandatoryReceive: false,
  mandatoryPick: false,
  mandatoryDeduct: false,
  mandatoryWmsOrder: false,
  negativePhysical: false,
  negativeFinancial: false,
  quarantineControl: false,
  inclPhysicalValueInCost: false,
  includePhysicalValueForAverage: false,
  itemProdReservationActive: false,
  itemProdReservation: 0,
  reserveByDate: false,
  reserveReversed: false,
  mcrReservation: 0,
  pdsDispositionCode: '',
  pdsCheck: false,
  pdsConsReq: false,
  pdsReqVendBatchDetail: false,
  pdsSameLot: false,
  pdsVendorCheckItem: 0,
  pdsPickCriteria: 0,
  pickingListBatchExpirationDateValidationRule: 0,
});

const valueKeys: Array<keyof InventModelGroupRecord> = [
  'inventModel',
  'stockedProduct',
  'postOnHandPhysical',
  'postOnHandFinancial',
  'postPhysicalRevenue',
  'postPhysicalPurchase',
  'standardCost',
  'mandatoryRegister',
  'mandatoryReceive',
  'mandatoryPick',
  'mandatoryDeduct',
  'mandatoryWmsOrder',
  'negativePhysical',
  'negativeFinancial',
  'quarantineControl',
  'inclPhysicalValueInCost',
  'includePhysicalValueForAverage',
  'itemProdReservationActive',
  'itemProdReservation',
  'reserveByDate',
  'reserveReversed',
  'mcrReservation',
  'pdsDispositionCode',
  'pdsCheck',
  'pdsConsReq',
  'pdsReqVendBatchDetail',
  'pdsSameLot',
  'pdsVendorCheckItem',
  'pdsPickCriteria',
  'pickingListBatchExpirationDateValidationRule',
];

export function InventModelGroupPage(): React.ReactElement {
  const { t } = useAppTranslation();
  const config = useMemo<EnterpriseListDetailsConfig<InventModelGroupRecord>>(() => {
    const modelOptions = [
      option(0, 'FIFO'),
      option(1, 'LIFO'),
      option(2, 'LIFO date'),
      option(3, 'Weighted average'),
      option(4, 'Weighted avg. date'),
      option(5, 'Standard cost'),
      option(6, 'Moving average'),
    ];
    const getValues = (record: InventModelGroupRecord): DetailValues => {
      const values: DetailValues = {};
      for (const key of valueKeys) values[key] = record[key] as DetailValue;
      values.inventModel = String(record.inventModel);
      values.itemProdReservation = String(record.itemProdReservation);
      values.pdsPickCriteria = String(record.pdsPickCriteria);
      values.pickingListBatchExpirationDateValidationRule = String(
        record.pickingListBatchExpirationDateValidationRule
      );
      return values;
    };
    const setValues = (
      record: InventModelGroupRecord,
      values: DetailValues
    ): InventModelGroupRecord => ({
      ...record,
      inventModel: num(values.inventModel),
      stockedProduct: bool(values.stockedProduct),
      postOnHandPhysical: bool(values.postOnHandPhysical),
      postOnHandFinancial: bool(values.postOnHandFinancial),
      postPhysicalRevenue: bool(values.postPhysicalRevenue),
      postPhysicalPurchase: bool(values.postPhysicalPurchase),
      standardCost: bool(values.standardCost),
      mandatoryRegister: bool(values.mandatoryRegister),
      mandatoryReceive: bool(values.mandatoryReceive),
      mandatoryPick: bool(values.mandatoryPick),
      mandatoryDeduct: bool(values.mandatoryDeduct),
      mandatoryWmsOrder: bool(values.mandatoryWmsOrder),
      negativePhysical: bool(values.negativePhysical),
      negativeFinancial: bool(values.negativeFinancial),
      quarantineControl: bool(values.quarantineControl),
      inclPhysicalValueInCost: bool(values.inclPhysicalValueInCost),
      includePhysicalValueForAverage: bool(values.includePhysicalValueForAverage),
      itemProdReservationActive: bool(values.itemProdReservationActive),
      itemProdReservation: num(values.itemProdReservation),
      reserveByDate: bool(values.reserveByDate),
      reserveReversed: bool(values.reserveReversed),
      mcrReservation: num(values.mcrReservation),
      pdsDispositionCode: str(values.pdsDispositionCode),
      pdsCheck: bool(values.pdsCheck),
      pdsConsReq: bool(values.pdsConsReq),
      pdsReqVendBatchDetail: bool(values.pdsReqVendBatchDetail),
      pdsSameLot: bool(values.pdsSameLot),
      pdsVendorCheckItem: num(values.pdsVendorCheckItem),
      pdsPickCriteria: num(values.pdsPickCriteria),
      pickingListBatchExpirationDateValidationRule: num(
        values.pickingListBatchExpirationDateValidationRule
      ),
    });
    return {
      recordTableName: 'InventModelGroup',
      dataSource: {
        type: 'remote',
        key: 'inventory-model-groups',
        load: inventModelGroupApi.list,
        create: inventModelGroupApi.create,
        update: inventModelGroupApi.update,
        delete: inventModelGroupApi.delete,
      },
      createRecord: emptyGroup,
      getPrimaryText: (record) => record.modelGroupId,
      getSecondaryText: (record) => record.name,
      matchesSearch: (record, query) =>
        `${record.modelGroupId} ${record.name}`
          .toLocaleLowerCase()
          .includes(query.trim().toLocaleLowerCase()),
      getValues,
      setValues,
      headerFields: [
        {
          id: 'modelGroupId',
          label: t('inventModelGroup.fields.id', 'Item model group'),
          width: 180,
          getValue: (record) => record.modelGroupId,
          setValue: (record, value) => ({ ...record, modelGroupId: str(value) }),
        },
        {
          id: 'name',
          label: t('inventModelGroup.fields.name', 'Name'),
          width: 180,
          getValue: (record) => record.name,
          setValue: (record, value) => ({ ...record, name: str(value) }),
        },
      ],
      sections: [
        {
          id: 'costing',
          title: t('inventModelGroup.sections.costing', 'Costing method & cost recognition'),
          defaultExpanded: true,
          gridTemplateColumns: SECTION_COLUMNS,
          groups: [
            {
              id: 'inventory-policy',
              title: t('inventModelGroup.groups.inventoryPolicy', 'INVENTORY POLICY'),
              fields: [
                {
                  name: 'stockedProduct',
                  label: t('inventModelGroup.fields.stockedProduct', 'Stocked product'),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                  disabled: true,
                },
                {
                  name: 'inventModel',
                  label: t('inventModelGroup.fields.inventModel', 'Inventory model'),
                  type: 'select',
                  options: modelOptions,
                  sectionTitle: t('inventModelGroup.groups.inventoryModel', 'INVENTORY MODEL'),
                },
              ],
            },
            {
              id: 'cost-price',
              title: t('inventModelGroup.groups.costPrice', 'COST PRICE'),
              fields: [
                {
                  name: 'inclPhysicalValueInCost',
                  label: t(
                    'inventModelGroup.fields.includePhysicalValue',
                    'Include physical value'
                  ),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                },
                {
                  name: 'standardCost',
                  label: t('inventModelGroup.fields.fixedReceiptPrice', 'Fixed receipt price'),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                  disabled: true,
                },
                {
                  name: 'includePhysicalValueForAverage',
                  label: t(
                    'inventModelGroup.fields.includeAveragePhysical',
                    'Include physical value in weighted average recalculation'
                  ),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                  disabled: true,
                },
              ],
            },
            {
              id: 'ledger',
              title: t('inventModelGroup.groups.ledger', 'LEDGER INTEGRATION'),
              fields: [
                {
                  name: 'postOnHandPhysical',
                  label: t(
                    'inventModelGroup.fields.postPhysicalInventory',
                    'Post physical inventory'
                  ),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                },
                {
                  name: 'postOnHandFinancial',
                  label: t(
                    'inventModelGroup.fields.postFinancialInventory',
                    'Post financial inventory'
                  ),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                },
              ],
            },
            {
              id: 'recognition',
              title: t('inventModelGroup.groups.recognition', 'RECOGNITION OF COST'),
              fields: [
                {
                  name: 'postPhysicalRevenue',
                  label: t(
                    'inventModelGroup.fields.deferredRevenue',
                    'Post to Deferred Revenue Account on Sales Delivery'
                  ),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                },
                {
                  name: 'postPhysicalPurchase',
                  label: t(
                    'inventModelGroup.fields.accrueLiability',
                    'Accrue liability on product receipt'
                  ),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                },
              ],
            },
          ],
        },
        {
          id: 'policies',
          title: t('inventModelGroup.sections.policies', 'Inventory policies'),
          defaultExpanded: true,
          gridTemplateColumns: SECTION_COLUMNS,
          groups: [
            {
              id: 'negative',
              title: t('inventModelGroup.groups.negative', 'NEGATIVE INVENTORY'),
              fields: [
                {
                  name: 'negativePhysical',
                  label: t(
                    'inventModelGroup.fields.negativePhysical',
                    'Physical negative inventory'
                  ),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                },
                {
                  name: 'negativeFinancial',
                  label: t(
                    'inventModelGroup.fields.negativeFinancial',
                    'Financial negative inventory'
                  ),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                },
                {
                  name: 'quarantineControl',
                  label: t('inventModelGroup.fields.quarantine', 'Quarantine management'),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                  disabled: true,
                  sectionTitle: t('inventModelGroup.groups.warehouse', 'WAREHOUSE MANAGEMENT'),
                },
              ],
            },
            {
              id: 'physical',
              title: t('inventModelGroup.groups.physical', 'PHYSICAL UPDATE'),
              fields: [
                {
                  name: 'mandatoryRegister',
                  label: t('inventModelGroup.fields.registration', 'Registration requirements'),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                },
                {
                  name: 'mandatoryReceive',
                  label: t('inventModelGroup.fields.receiving', 'Receiving requirements'),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                },
                {
                  name: 'mandatoryPick',
                  label: t('inventModelGroup.fields.picking', 'Picking requirements'),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                },
                {
                  name: 'mandatoryDeduct',
                  label: t('inventModelGroup.fields.deduction', 'Deduction requirements'),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                },
                {
                  name: 'reserveByDate',
                  label: t('inventModelGroup.fields.fifoDate', 'FIFO date-controlled'),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                  disabled: true,
                  sectionTitle: t('inventModelGroup.groups.reservation', 'RESERVATION'),
                },
              ],
            },
            {
              id: 'reservation',
              fields: [
                {
                  name: 'reserveReversed',
                  label: t('inventModelGroup.fields.backwardShipDate', 'Backward from ship date'),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                  disabled: true,
                },
                {
                  name: 'mcrReservation',
                  label: t(
                    'inventModelGroup.fields.itemSalesReservation',
                    'Item sales reservation'
                  ),
                  type: 'select',
                  options: [
                    option(0, 'Default'),
                    option(1, 'Automatic'),
                    option(2, 'Explosion'),
                    option(3, 'Manual'),
                  ],
                  disabled: true,
                },
                {
                  name: 'pdsSameLot',
                  label: t('inventModelGroup.fields.sameBatch', 'Same batch selection'),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                  disabled: true,
                },
                {
                  name: 'pdsConsReq',
                  label: t('inventModelGroup.fields.consolidate', 'Consolidate requirement'),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                  disabled: true,
                },
                {
                  name: 'pdsCheck',
                  label: t('inventModelGroup.fields.fefoDate', 'FEFO date-controlled'),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                  disabled: true,
                },
              ],
            },
            {
              id: 'batch',
              fields: [
                {
                  name: 'pdsPickCriteria',
                  label: t('inventModelGroup.fields.pickCriteria', 'Pick criteria'),
                  type: 'select',
                  options: [option(0, 'None'), option(1, 'Expiration date')],
                  disabled: true,
                },
                {
                  name: 'pickingListBatchExpirationDateValidationRule',
                  label: t(
                    'inventModelGroup.fields.validateBatchExpiration',
                    'Validate batch expiration'
                  ),
                  type: 'select',
                  options: [option(0, 'None'), option(1, 'Validate')],
                  disabled: true,
                },
                {
                  name: 'pdsDispositionCode',
                  label: t('inventModelGroup.fields.dispositionCode', 'Batch disposition code'),
                  type: 'text',
                  disabled: true,
                  sectionTitle: t(
                    'inventModelGroup.groups.dispositionCode',
                    'BATCH DISPOSITION CODE'
                  ),
                },
              ],
            },
            {
              id: 'vendor',
              title: t('inventModelGroup.groups.vendorBatch', 'VENDOR BATCH'),
              fields: [
                {
                  name: 'pdsReqVendBatchDetail',
                  label: t('inventModelGroup.fields.purchaseRegistration', 'Purchase registration'),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                  disabled: true,
                },
                {
                  name: 'pdsVendorCheckItem',
                  label: t(
                    'inventModelGroup.fields.approvedVendorCheck',
                    'Approved vendor check method'
                  ),
                  type: 'select',
                  options: [
                    option(0, 'No check'),
                    option(1, 'Warning only'),
                    option(2, 'Not allowed'),
                  ],
                  disabled: true,
                  sectionTitle: t('inventModelGroup.groups.approvedVendor', 'APPROVED VENDOR LIST'),
                },
                {
                  name: 'itemProdReservationActive',
                  label: t(
                    'inventModelGroup.fields.overrideProdReservation',
                    'Override item production reservation'
                  ),
                  type: 'boolean',
                  booleanVariant: 'checkbox',
                  disabled: true,
                },
                {
                  name: 'itemProdReservation',
                  label: t('inventModelGroup.fields.prodReservation', 'Reservation'),
                  type: 'select',
                  options: [option(0, 'Manual'), option(1, 'Automatic')],
                  disabled: true,
                },
              ],
            },
          ],
        },
      ],
      permissions: {
        view: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
        create: PERMISSIONS.INVENTORY_TRANSACTION_CREATE,
        edit: PERMISSIONS.INVENTORY_TRANSACTION_EDIT,
        delete: PERMISSIONS.INVENTORY_TRANSACTION_DELETE,
      },
      validate: (record) => ({
        ...(!record.modelGroupId.trim()
          ? {
              modelGroupId: t('validation.required', {
                field: t('inventModelGroup.fields.id', 'Item model group'),
              }),
            }
          : {}),
        ...(!record.name.trim()
          ? { name: t('validation.required', { field: t('inventModelGroup.fields.name', 'Name') }) }
          : {}),
        ...(basicSetupError(record) ? { inventModel: basicSetupError(record)! } : {}),
      }),
      presentation: {
        mode: 'list',
        listInitiallyVisible: true,
        listWidth: 232,
        listMinWidth: 200,
        listMaxWidth: 360,
        listResizable: true,
        recordHeaderMinHeight: 96,
      },
    };
  }, [t]);

  return (
    <ListDetailsPage
      variant="enterprise"
      title={t('inventModelGroup.title', 'Item model groups')}
      config={config}
    />
  );
}
