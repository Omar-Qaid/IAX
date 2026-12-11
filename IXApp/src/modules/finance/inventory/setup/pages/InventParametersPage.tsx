import { INVENTORY_ROUTE_PATHS } from '@modules/finance/inventory/routes/inventoryRoutePaths';
import { useSiteWarehouseOptions } from '@modules/Shared/components/site-warehouse-lookup';
import { INVENTORY_ROUTE_PATHS as MASTER_INVENTORY_ROUTES } from '@modules/finance/inventory/routes/inventoryRoutePaths';
import React, { useMemo } from 'react';
import { errorMessage } from '@core/errors/errorMessage';
import { ErrorState } from '@shared/components/feedback/ErrorState';
import { LoadingState } from '@shared/components/feedback/LoadingState';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SetupPage } from '@patterns/setup/SetupPage';
import type { SetupNavigationItem, SetupSectionConfig, SetupValues } from '@patterns/setup/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { inventParametersApi, type InventParametersRecord } from '../api/inventParametersApi';

const journalTypes = { movement: 0, adjustment: 1, counting: 2, transfer: 3 } as const;

export function InventParametersPage(): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const queryClient = useQueryClient();
  const queryKey = ['inventory', 'parameters', company] as const;
  const parameters = useQuery({
    queryKey,
    queryFn: ({ signal }) => inventParametersApi.get(signal),
  });
  // Sites and warehouses come from the sales order's shared source.
  const siteWarehouses = useSiteWarehouseOptions();
  const lookups = useQuery({
    queryKey: ['inventory', 'parameters', 'lookups', company],
    queryFn: ({ signal }) => inventParametersApi.lookups(signal),
  });

  const navigationItems = useMemo<SetupNavigationItem[]>(
    () => [
      { id: 'general', label: t('inventParameters.navigation.general', 'General') },
      { id: 'journalNames', label: t('inventParameters.navigation.journalNames', 'Journal names') },
    ],
    [t]
  );

  const sections = useMemo<SetupSectionConfig[]>(() => {
    const option = (id: string, name: string, suffix?: string) => ({
      value: id,
      label: name ? `${id} - ${name}${suffix ?? ''}` : `${id}${suffix ?? ''}`,
    });
    const journalOptions = (type: number) => [
      { value: '', label: '' },
      ...(lookups.data?.journalNames
        .filter((x) => x.journalType === type)
        .map((x) => option(x.id, x.name)) ?? []),
    ];
    return [
      {
        id: 'general',
        title: t('inventParameters.sections.general', 'General'),
        fields: [
          {
            name: 'defaultUnitId',
            label: t('inventParameters.fields.defaultUnit', 'Default unit'),
            type: 'select',
            masterRoute: INVENTORY_ROUTE_PATHS.UNITS_OF_MEASURE,
            options: [
              { value: '', label: '' },
              ...(lookups.data?.units.map((x) => option(x.id, x.name)) ?? []),
            ],
          },
          {
            masterRoute: MASTER_INVENTORY_ROUTES.SITES,
            name: 'multiSiteDefaultInventSiteId',
            label: t('inventParameters.fields.defaultSite', 'Default site'),
            type: 'select',
            // D365: multisite activation value, not a document default.
            disabled: true,
            options: [
              { value: '', label: '' },
              ...(siteWarehouses.data?.sites.map((x) => option(x.id, x.name)) ?? []),
            ],
          },
          {
            masterRoute: MASTER_INVENTORY_ROUTES.WAREHOUSES,
            name: 'multiSiteDefaultInventLocationId',
            label: t('inventParameters.fields.defaultWarehouse', 'Default warehouse'),
            type: 'select',
            disabled: true,
            options: [
              { value: '', label: '' },
              ...(siteWarehouses.data?.warehouses.map((x) =>
                option(x.id, x.name, ` (${x.siteId})`)
              ) ?? []),
            ],
          },
          {
            name: 'reserveOnOrdered',
            label: t('inventParameters.fields.reserveOnOrdered', 'Reserve ordered items'),
            type: 'boolean',
            disabled: true,
          },
          {
            name: 'mandatoryItemTaxGroup',
            label: t(
              'inventParameters.fields.mandatoryItemTaxGroup',
              'Mandatory item sales tax group'
            ),
            type: 'boolean',
          },
          {
            name: 'lockCounting',
            label: t('inventParameters.fields.lockCounting', 'Lock items during counting'),
            type: 'boolean',
          },
        ],
      },
      {
        id: 'journalNames',
        title: t('inventParameters.sections.journalNames', 'Journal names'),
        fields: [
          {
            name: 'movementJournalNameId',
            label: t('inventParameters.fields.movementJournal', 'Movement'),
            type: 'select',
            masterRoute: INVENTORY_ROUTE_PATHS.JOURNAL_NAMES,
            options: journalOptions(journalTypes.movement),
          },
          {
            name: 'lossProfitJournalNameId',
            label: t('inventParameters.fields.adjustmentJournal', 'Inventory adjustment'),
            type: 'select',
            masterRoute: INVENTORY_ROUTE_PATHS.JOURNAL_NAMES,
            options: journalOptions(journalTypes.adjustment),
          },
          {
            name: 'transferJournalNameId',
            label: t('inventParameters.fields.transferJournal', 'Transfer'),
            type: 'select',
            masterRoute: INVENTORY_ROUTE_PATHS.JOURNAL_NAMES,
            options: journalOptions(journalTypes.transfer),
          },
          {
            name: 'countJournalNameId',
            label: t('inventParameters.fields.countingJournal', 'Counting'),
            type: 'select',
            masterRoute: INVENTORY_ROUTE_PATHS.JOURNAL_NAMES,
            options: journalOptions(journalTypes.counting),
          },
        ],
      },
    ];
  }, [lookups.data, siteWarehouses.data, t]);

  if (parameters.isLoading || lookups.isLoading) return <LoadingState />;
  const error = parameters.error ?? lookups.error;
  if (error || !parameters.data || !lookups.data)
    return (
      <ErrorState
        message={errorMessage(error, t('errors.generic', 'Unable to load inventory parameters.'))}
        onRetry={() => {
          void parameters.refetch();
          void lookups.refetch();
        }}
      />
    );

  const initialValues: SetupValues = { ...parameters.data };
  return (
    <SetupPage
      key={`${company}-${parameters.data.recId}`}
      title={t('inventParameters.title', 'Inventory and warehouse management parameters')}
      viewLabel={t('common.standardView', 'Standard view')}
      navigationItems={navigationItems}
      sections={sections}
      initialValues={initialValues}
      saveLabel={t('actions.save')}
      optionsLabel={t('customerCommands.options')}
      yesLabel={t('common.yes', 'Yes')}
      noLabel={t('common.no', 'No')}
      savedMessage={t('inventParameters.saved', 'Inventory parameters saved.')}
      onSave={async (values) => {
        const siteId = String(values.multiSiteDefaultInventSiteId ?? '');
        const warehouseId = String(values.multiSiteDefaultInventLocationId ?? '');
        if (values.reserveOnOrdered === true)
          throw new Error('Reservation against ordered supply is disabled in basic inventory.');
        if (
          warehouseId &&
          !(siteWarehouses.data?.warehouses ?? []).some(
            (x) => x.id === warehouseId && x.siteId === siteId
          )
        )
          throw new Error('The default warehouse must belong to the selected default site.');
        const saved = await inventParametersApi.save(values as unknown as InventParametersRecord);
        queryClient.setQueryData(queryKey, saved);
      }}
    />
  );
}
