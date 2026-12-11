import { ORGANIZATION_ROUTE_PATHS } from '@core/routing/organizationRoutePaths';
import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { FastTabField, FastTabSection } from '@patterns/dialog-fast-tabs/FastTabsDialog';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { listHcmWorkers } from '@modules/Shared/services/hcmWorkers';
import type { InventJournal } from '../api/inventJournalApi';
import { InventJournalCreateDialog, JOURNAL_CREATE_WIDTH as W } from './InventJournalCreateDialog';
import { COUNTING_JOURNAL_KIND } from './inventJournalKinds';

/**
 * D365 "Create inventory journal" for a counting journal: the inventory journal drawer with the
 * Counting by FastTab and the Counting and Employee groups of Setup, Overview collapsed as D365
 * opens it.
 *
 * Counting by (InventDimFixed) is read only: Create lines: on-hand counts per site and warehouse
 * here, so those two are on and the other dimensions are not counted by. The counting status
 * registration policy has no engine and stays empty. The worker is saved on the journal.
 */
export function InventJournalCountingCreateDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (journal: InventJournal) => void;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const create = (key: string, fallback: string) => t(`inventJournalCreate.${key}`, fallback);
  const field = (key: string, fallback: string) =>
    t(`inventJournalTransMovement.fields.${key}`, fallback);
  const workers = useQuery({
    queryKey: ['organization', 'workers', company],
    queryFn: ({ signal }) => listHcmWorkers(signal),
    enabled: open,
  });

  const countingBy = useMemo<FastTabSection>(() => {
    const dimension = (
      name: string,
      text: string,
      column: number,
      on: boolean,
      group?: string
    ): FastTabField => ({
      name: `countBy_${name}`,
      label: text,
      type: 'boolean',
      disabled: true,
      column,
      group,
      valueGetter: () => on,
    });
    return {
      id: 'counting-by',
      title: create('countingBy', 'Counting by'),
      columns: 3,
      fields: [
        dimension(
          'configuration',
          create('dims.configuration', 'Configuration'),
          1,
          false,
          create('fixedView', 'Fixed view')
        ),
        dimension('size', create('dims.size', 'Size'), 1, false),
        dimension('color', create('dims.color', 'Color'), 1, false),
        dimension('style', create('dims.style', 'Style'), 1, false),
        dimension('version', create('dims.version', 'Version'), 2, false),
        dimension('site', field('site', 'Site'), 2, true),
        dimension('warehouse', field('warehouse', 'Warehouse'), 2, true),
        dimension('inventoryStatus', create('dims.inventoryStatus', 'Inventory status'), 2, false),
        dimension('location', create('dims.location', 'Location'), 3, false),
        dimension('licensePlate', create('dims.licensePlate', 'License plate'), 3, false),
        dimension('batchNumber', create('dims.batchNumber', 'Batch number'), 3, false),
        dimension('serialNumber', create('dims.serialNumber', 'Serial number'), 3, false),
        dimension('owner', create('dims.owner', 'Owner'), 3, false),
      ],
    };
    // create/field only read t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]);

  const setupFields = useMemo<FastTabField[]>(
    () => [
      {
        name: 'countingStatusPolicy',
        label: create('countingStatusPolicy', 'Counting status registration policy'),
        type: 'display',
        disabled: true,
        column: 2,
        width: W.wide,
        group: create('counting', 'Counting'),
        valueGetter: () => '',
      },
      {
        name: 'worker',
        label: create('worker', 'Worker'),
        type: 'select',
        masterRoute: ORGANIZATION_ROUTE_PATHS.HCM_WORKERS,
        column: 3,
        width: W.standard,
        group: create('employee', 'Employee'),
        options: [
          { value: '', label: '' },
          ...(workers.data ?? []).map((x) => ({
            value: String(x.recordId),
            label: x.name ? `${x.personnelNumber} - ${x.name}` : x.personnelNumber,
          })),
        ],
      },
    ],
    // create only reads t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, workers.data]
  );

  return (
    <InventJournalCreateDialog
      kind={COUNTING_JOURNAL_KIND}
      open={open}
      onClose={onClose}
      onCreated={onCreated}
      sectionsAfterOverview={[countingBy]}
      setupFields={setupFields}
      overviewExpanded={false}
      loading={workers.isLoading}
      extraLoadError={workers.error}
      onExtraLoadRetry={() => {
        if (workers.isError) void workers.refetch();
      }}
    />
  );
}
