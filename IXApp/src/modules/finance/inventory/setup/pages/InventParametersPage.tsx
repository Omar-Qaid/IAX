import { INVENTORY_ROUTE_PATHS } from '@modules/finance/inventory/routes/inventoryRoutePaths';
import React from 'react';
import { errorMessage } from '@core/errors/errorMessage';
import { ErrorState } from '@shared/components/feedback/ErrorState';
import { LoadingState } from '@shared/components/feedback/LoadingState';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SetupPage } from '@patterns/setup/SetupPage';
import type { SetupFieldConfig, SetupSectionConfig, SetupValue } from '@patterns/setup/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import {
  customerParametersApi,
  parameterValues,
} from '@modules/finance/accounts-receivable/setup/api/customerParametersApi';
import {
  vendorParametersApi,
  vendorParameterValues,
} from '@modules/finance/accounts-payable/parameters/api/vendorParametersApi';
import { inventParametersApi, type InventParametersRecord } from '../api/inventParametersApi';

const journalTypes = { movement: 0, adjustment: 1, counting: 2, transfer: 3 } as const;

/** Parameters IXApi stores; every other control of the form is shown read-only. */
const storedFields = [
  'defaultUnitId',
  'movementJournalNameId',
  'lossProfitJournalNameId',
  'transferJournalNameId',
  'countJournalNameId',
  'reserveOnOrdered',
  'mandatoryItemTaxGroup',
  'lockCounting',
] as const;

/**
 * Controls of the reference form that basic inventory does not store (WMS, BOM, packing material,
 * KPI goals, closing batch helpers, transfer-order delivery tolerances). They show D365's default,
 * read-only, and are never sent on save.
 */
const unstoredDefaults: Record<string, SetupValue> = {
  endOutputInventoryOrder: true,
  barcodeSetup: '',
  weightUnit: '',
  lengthUnit: '',
  volumeUnit: '',
  manualSortCodes: false,
  checkDigits: 'none',
  calculatePackingMaterialFees: false,
  fallbackWarehouse: '',
  boxingLogic: false,
  allowEmptyBatchAttributes: false,
  intercompanyOnHandNonZero: false,
  skipOnHandCleanUp: false,
  bomJournalNameId: '',
  tagCountingJournalNameId: '',
  itemArrivalJournalNameId: '',
  productionInputJournalNameId: '',
  batchMergeJournalNameId: '',
  ownershipChangeJournalNameId: '',
  standardWidth: 1,
  standardDepth: 1,
  standardHeight: 1,
  itemsPerBundle: 0,
  postPhysicalTax: false,
  automaticAddition: true,
  maxUnitCostPrice: '',
  lastPriceHistory: true,
  closingExtraBatchHelpers: 5,
  closingHelperBatchGroup: '',
  closingItemsPerBundle: 40,
  calculationGroup: '',
  costBreakdown: 'no',
  variancesToStandard: 'summarized',
  inventoryAccuracy: 0,
  annualInventoryTurn: 0,
  daysToTurnInventory: 0,
  allowAggregationAfter: 'threeYears',
  fallbackCostSequence: 'lastIssue',
  transferReserveAutomatically: false,
  overrideFefoDateControl: false,
  acceptOverdelivery: false,
  acceptUnderdelivery: false,
  pickingRouteStatus: 'activated',
  transferFulfillmentPolicy: '',
};

/** D365 Inventory management > Setup > Inventory and warehouse management parameters. */
export function InventParametersPage(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  return <CompanyInventParameters key={company} company={company} />;
}

function CompanyInventParameters({ company }: { company: string }): React.ReactElement {
  const { t } = useAppTranslation();
  const queryClient = useQueryClient();
  const queryKey = ['inventory', 'parameters', company] as const;
  const parameters = useQuery({
    queryKey,
    queryFn: ({ signal }) => inventParametersApi.get(signal),
  });
  const lookups = useQuery({
    queryKey: ['inventory', 'parameters', 'lookups', company],
    queryFn: ({ signal }) => inventParametersApi.lookups(signal),
  });
  // "Physical posting" shows the AR / AP PostPackingSlip parameters; they are edited on those forms.
  const customer = useQuery({
    queryKey: ['accounts-receivable', 'customer-parameters', company] as const,
    queryFn: ({ signal }) => customerParametersApi.get(company, signal),
  });
  const vendor = useQuery({
    queryKey: ['vendor-parameters', company],
    queryFn: ({ signal }) => vendorParametersApi.get(company, signal),
  });

  const queries = [parameters, lookups, customer, vendor];
  if (queries.some((q) => q.isLoading)) return <LoadingState />;
  const error = queries.find((q) => q.error)?.error;
  if (error || !parameters.data || !lookups.data)
    return (
      <ErrorState
        message={errorMessage(error, t('errors.generic', 'Unable to load inventory parameters.'))}
        onRetry={() => queries.filter((q) => q.error).forEach((q) => void q.refetch())}
      />
    );

  const data = parameters.data;
  const lookupData = lookups.data;
  const label = (name: string, fallback: string) => t(`inventParameters.fields.${name}`, fallback);
  const group = (name: string, fallback: string) => t(`inventParameters.groups.${name}`, fallback);
  const option = (value: string, text: string) => ({ value, label: text });
  const blank = [option('', '')];
  const journalOptions = (type: number) => [
    ...blank,
    ...lookupData.journalNames
      .filter((x) => x.journalType === type)
      .map((x) => option(x.id, x.name ? `${x.id} - ${x.name}` : x.id)),
  ];
  const stored = (
    name: (typeof storedFields)[number],
    fallback: string,
    type: SetupFieldConfig['type'],
    placement: { column: string; group?: string },
    extra: Partial<SetupFieldConfig> = {}
  ): SetupFieldConfig => ({ name, label: label(name, fallback), type, ...placement, ...extra });
  const unstored = (
    name: string,
    fallback: string,
    type: SetupFieldConfig['type'],
    placement: { column: string; group?: string },
    options?: Array<{ value: string; label: string }>
  ): SetupFieldConfig => ({
    name,
    label: label(name, fallback),
    type,
    options: options ?? (type === 'select' ? blank : undefined),
    disabled: true,
    ...placement,
  });
  const readOnlyPosting = (name: string, fallback: string, column: string): SetupFieldConfig => ({
    name,
    label: label(name, fallback),
    type: 'boolean',
    disabled: true,
    column,
  });
  const journalName = (
    name: (typeof storedFields)[number],
    fallback: string,
    type: number
  ): SetupFieldConfig =>
    stored(
      name,
      fallback,
      'select',
      { column: name },
      {
        masterRoute: INVENTORY_ROUTE_PATHS.JOURNAL_NAMES,
        options: journalOptions(type),
      }
    );

  const sections: SetupSectionConfig[] = [
    {
      id: 'general',
      tab: 'general',
      title: t('inventParameters.sections.general', 'General'),
      fields: [
        unstored('endOutputInventoryOrder', 'End output inventory order', 'boolean', {
          column: 'rules',
          group: group('pickAndShip', 'Pick and ship rules'),
        }),
        unstored('barcodeSetup', 'Barcode setup', 'select', { column: 'rules' }),
        stored(
          'reserveOnOrdered',
          'Reserve ordered items',
          'boolean',
          {
            column: 'rules',
            group: group('reservation', 'Reservation'),
          },
          {
            // Reservation against ordered supply is outside basic inventory.
            disabled: true,
          }
        ),
        stored('lockCounting', 'Lock items during count', 'boolean', {
          column: 'rules',
          group: group('counting', 'Counting'),
        }),
        stored(
          'defaultUnitId',
          'Unit',
          'select',
          {
            column: 'rules',
            group: group('defaultValues', 'Default values'),
          },
          {
            masterRoute: INVENTORY_ROUTE_PATHS.UNITS_OF_MEASURE,
            options: [
              ...blank,
              ...lookupData.units.map((x) => option(x.id, x.name ? `${x.id} - ${x.name}` : x.id)),
            ],
          }
        ),
        unstored('weightUnit', 'Weight unit', 'select', {
          column: 'units',
          group: group('physicalDimensionUnits', 'Physical dimension units'),
        }),
        unstored('lengthUnit', 'Length unit', 'select', { column: 'units' }),
        unstored('volumeUnit', 'Volume unit', 'select', { column: 'units' }),
        unstored('manualSortCodes', 'Manual sort codes', 'boolean', {
          column: 'units',
          group: group('locations', 'Locations'),
        }),
        unstored('checkDigits', 'Check digits', 'select', { column: 'units' }, [
          option('none', t('inventParameters.options.none', 'None')),
        ]),
        unstored('calculatePackingMaterialFees', 'Calculate packing material fees', 'boolean', {
          column: 'units',
          group: group('packingMaterial', 'Packing material'),
        }),
        unstored('fallbackWarehouse', 'Fallback warehouse', 'select', {
          column: 'other',
          group: group('fallbackWarehouse', 'Fallback warehouse'),
        }),
        stored('mandatoryItemTaxGroup', 'Mandatory item sales tax group', 'boolean', {
          column: 'other',
          group: group('itemSalesTaxGroup', 'Item sales tax group'),
        }),
        unstored('boxingLogic', 'Boxing logic for picking workbench', 'boolean', {
          column: 'other',
          group: group('boxingLogic', 'Boxing logic'),
        }),
        unstored('allowEmptyBatchAttributes', 'Allow empty batch attributes values', 'boolean', {
          column: 'other',
          group: group('batchAttribute', 'Batch attribute'),
        }),
        unstored(
          'intercompanyOnHandNonZero',
          'Enable intercompany on-hand to only show items with non-zero quantity',
          'boolean',
          {
            column: 'other',
            group: group(
              'intercompanyOnHand',
              "Don't show items with zero on-hand quantity in the intercompany on-hand list"
            ),
          }
        ),
        unstored('skipOnHandCleanUp', 'Skip on-hand aggregation and clean up', 'boolean', {
          column: 'other',
          group: group('onHandCleanUp', 'On-hand consistency check clean up'),
        }),
      ],
    },
    {
      id: 'journals',
      tab: 'journals',
      title: t('inventParameters.sections.journalNames', 'Journal names'),
      fields: [
        journalName('movementJournalNameId', 'Movement', journalTypes.movement),
        journalName('lossProfitJournalNameId', 'Inventory adjustment', journalTypes.adjustment),
        journalName('transferJournalNameId', 'Transfer', journalTypes.transfer),
        journalName('countJournalNameId', 'Counting', journalTypes.counting),
        unstored('bomJournalNameId', 'BOM', 'select', { column: 'bom' }),
        unstored('tagCountingJournalNameId', 'Tag counting', 'select', { column: 'tag' }),
        unstored('itemArrivalJournalNameId', 'Item arrival', 'select', { column: 'arrival' }),
        unstored('productionInputJournalNameId', 'Production input', 'select', {
          column: 'production',
        }),
        unstored('batchMergeJournalNameId', 'Batch merge', 'select', { column: 'batchMerge' }),
        unstored('ownershipChangeJournalNameId', 'Ownership change', 'select', {
          column: 'ownership',
        }),
      ],
    },
    {
      id: 'locations',
      tab: 'locations',
      title: t('inventParameters.sections.locationSizes', 'Location sizes'),
      fields: [
        unstored('standardWidth', 'Standard width', 'number', { column: 'width' }),
        unstored('standardDepth', 'Standard depth', 'number', { column: 'depth' }),
        unstored('standardHeight', 'Standard height', 'number', { column: 'height' }),
      ],
    },
    {
      id: 'inventory-accounting',
      tab: 'inventory-accounting',
      title: t('inventParameters.sections.inventoryAccounting', 'Inventory accounting'),
      note: t(
        'inventParameters.notes.physicalPosting',
        'Post product receipt in ledger and Post packing slip in ledger are set in the accounts payable and accounts receivable parameters.'
      ),
      fields: [
        unstored('itemsPerBundle', 'Number of items per bundle', 'number', {
          column: 'activation',
          group: group('itemPriceActivation', 'Item price activation'),
        }),
        unstored('postPhysicalTax', 'Post physical sales tax', 'boolean', {
          column: 'physical',
          group: group('physicalPosting', 'Physical posting'),
        }),
        readOnlyPosting('postProductReceipt', 'Post product receipt in ledger', 'physical'),
        readOnlyPosting('postPackingSlip', 'Post packing slip in ledger', 'physical'),
        unstored('automaticAddition', 'Automatic addition', 'boolean', {
          column: 'transactions',
          group: group('inventoryTransactions', 'Inventory transactions'),
        }),
        unstored('maxUnitCostPrice', 'Maximum unit cost price', 'text', {
          column: 'transactions',
        }),
        unstored('lastPriceHistory', 'Last price history', 'boolean', {
          column: 'itemPrice',
          group: group('itemPrice', 'Item price'),
        }),
        unstored('closingExtraBatchHelpers', 'Extra batch helpers', 'number', {
          column: 'closing',
          group: group('closing', 'Closing'),
        }),
        unstored('closingHelperBatchGroup', 'Helper batch group', 'select', { column: 'closing' }),
        unstored('closingItemsPerBundle', 'Number of items per bundle', 'number', {
          column: 'closing',
        }),
        unstored('calculationGroup', 'Calculation group', 'select', {
          column: 'calculation',
          group: group('calculation', 'Calculation'),
        }),
        unstored(
          'costBreakdown',
          'Cost breakdown',
          'select',
          {
            column: 'calculation',
            group: group('costControl', 'Cost control'),
          },
          [option('no', t('common.no', 'No'))]
        ),
        unstored(
          'variancesToStandard',
          'Variances to standard',
          'select',
          {
            column: 'calculation',
          },
          [option('summarized', t('inventParameters.options.summarized', 'Summarized'))]
        ),
        unstored('inventoryAccuracy', 'Inventory accuracy', 'number', {
          column: 'kpi',
          group: group('kpiGoals', 'KPI goals'),
        }),
        unstored('annualInventoryTurn', 'Annual inventory turn', 'number', { column: 'kpi' }),
        unstored('daysToTurnInventory', 'Days to turn inventory', 'number', { column: 'kpi' }),
        unstored(
          'allowAggregationAfter',
          'Allow aggregation after',
          'select',
          {
            column: 'cache',
            group: group('costStatementCache', 'Cost statement cache'),
          },
          [option('threeYears', t('inventParameters.options.threeYears', '3 years'))]
        ),
        unstored(
          'fallbackCostSequence',
          'Fallback cost sequence',
          'select',
          {
            column: 'cache',
            group: group('movingAverage', 'Moving average'),
          },
          [
            option(
              'lastIssue',
              t('inventParameters.options.lastIssue', 'Last issue - Active cost - Item price')
            ),
          ]
        ),
      ],
    },
    {
      id: 'transfer-orders',
      tab: 'transfer-orders',
      title: t('inventParameters.sections.transferOrders', 'Transfer orders'),
      fields: [
        unstored('transferReserveAutomatically', 'Reserve items automatically', 'boolean', {
          column: 'transfer',
          group: group('transferOrders', 'Transfer orders'),
        }),
        unstored('overrideFefoDateControl', 'Override FEFO date control', 'boolean', {
          column: 'transfer',
        }),
        unstored('acceptOverdelivery', 'Accept overdelivery', 'boolean', { column: 'transfer' }),
        unstored('acceptUnderdelivery', 'Accept underdelivery', 'boolean', { column: 'transfer' }),
        unstored('pickingRouteStatus', 'Picking route status', 'select', { column: 'transfer' }, [
          option('activated', t('inventParameters.options.activated', 'Activated')),
        ]),
        unstored('transferFulfillmentPolicy', 'Transfer order fulfillment policy', 'select', {
          column: 'wms',
          group: group('warehouseManagement', 'Warehouse management'),
        }),
      ],
    },
  ];

  /** The form's navigation tabs, in D365's order; tabs without settings show the empty message. */
  const navigationItems = [
    ['general', 'General', 'Set up Inventory management'],
    ['journals', 'Journals', 'Select journal names for inventory'],
    ['bills-of-materials', 'Bills of materials'],
    ['locations', 'Locations', 'Set up location sizes'],
    ['inventory-accounting', 'Inventory accounting', 'Set up inventory accounting'],
    ['transfer-orders', 'Transfer orders', 'Set up default priorities for transfer orders'],
    ['quality-management', 'Quality management'],
    ['inventory-dimensions', 'Inventory dimensions'],
    ['product-compliance', 'Product compliance'],
    ['commodity-pricing', 'Commodity pricing'],
    ['print-management', 'Print management'],
    ['number-sequences', 'Number sequences'],
  ].map(([id, text, description]) => ({
    id,
    label: t(`inventParameters.tabs.${id}`, text),
    description: description ? t(`inventParameters.tabDescriptions.${id}`, description) : undefined,
  }));

  return (
    <SetupPage
      key={`${company}-${data.recId}`}
      title={t('inventParameters.title', 'Inventory and warehouse management parameters')}
      viewLabel={t('common.standardView', 'Standard view')}
      navigationItems={navigationItems}
      emptyTabMessage={t(
        'inventParameters.emptyTab',
        'These settings are outside the basic inventory scope.'
      )}
      sections={sections}
      initialValues={{
        ...unstoredDefaults,
        ...Object.fromEntries(storedFields.map((name) => [name, data[name]])),
        // D365 defaults both to Yes until the AP / AR parameters are created.
        postProductReceipt: vendor.data ? vendorParameterValues(vendor.data).postPackingSlip : true,
        postPackingSlip: customer.data ? parameterValues(customer.data).postPackingSlip : true,
      }}
      saveLabel={t('actions.save')}
      optionsLabel={t('customerCommands.options')}
      yesLabel={t('common.yes', 'Yes')}
      noLabel={t('common.no', 'No')}
      savedMessage={t('inventParameters.saved', 'Inventory parameters saved.')}
      onSave={async (values) => {
        if (values.reserveOnOrdered === true)
          throw new Error('Reservation against ordered supply is disabled in basic inventory.');
        // Fields this page does not edit (the multisite defaults) keep their stored value.
        const input: InventParametersRecord = {
          ...data,
          ...Object.fromEntries(storedFields.map((name) => [name, values[name]])),
        } as InventParametersRecord;
        queryClient.setQueryData(queryKey, await inventParametersApi.save(input));
      }}
    />
  );
}
