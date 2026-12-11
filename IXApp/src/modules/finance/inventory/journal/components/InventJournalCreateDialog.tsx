import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FastTabsDrawer } from '@patterns/drawer-fast-tabs';
import type {
  FastTabField,
  FastTabSection,
  FastTabValue,
} from '@patterns/dialog-fast-tabs/FastTabsDialog';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { errorMessage } from '@core/errors/errorMessage';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { inventJournalApi, type InventJournal } from '../api/inventJournalApi';
import { inventJournalNameApi } from '../api/inventJournalNameApi';
import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';
import type { InventJournalKind } from './inventJournalKinds';
import { useSiteWarehouseOptions } from '@modules/Shared/components/site-warehouse-lookup';

export type InventJournalCreateValues = Record<string, FastTabValue>;
type Values = InventJournalCreateValues;

/** Field widths of the D365 form (px). */
export const JOURNAL_CREATE_WIDTH = { short: 86, standard: 135, wide: 183 } as const;
const W = JOURNAL_CREATE_WIDTH;

/**
 * D365 "Create inventory journal" drawer, composed like the sales order quick create
 * (FastTabsDrawer): Overview (name, journal, description, site, warehouse), General (voucher and
 * posting settings) and Setup (reservation). The journal name decides the journal type and its
 * settings, so General and Setup show the chosen name's values read only; the journal number is
 * allocated on OK from the name's voucher series. The site and warehouse become the default
 * inventory dimensions of the lines. Only the names of the page's journal type are offered.
 */
export function InventJournalCreateDialog({
  kind,
  open,
  onClose,
  onCreated,
  sectionsAfterOverview = [],
  setupFields = [],
  overviewExpanded = true,
  loading: extraLoading = false,
  extraLoadError,
  onExtraLoadRetry,
}: {
  kind: InventJournalKind;
  open: boolean;
  onClose: () => void;
  onCreated: (journal: InventJournal) => void;
  /** Journal-type FastTabs between Overview and General (counting: Counting by). */
  sectionsAfterOverview?: FastTabSection[];
  /** Journal-type fields after Reservation in Setup (counting: policy and worker). */
  setupFields?: FastTabField[];
  overviewExpanded?: boolean;
  loading?: boolean;
  extraLoadError?: unknown;
  onExtraLoadRetry?: () => void;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const label = (key: string, fallback: string) =>
    t(`inventJournalTransMovement.fields.${key}`, fallback);
  const create = (key: string, fallback: string) => t(`inventJournalCreate.${key}`, fallback);
  const lookups = useQuery({
    queryKey: ['inventory', 'journal', 'create-lookups', company],
    queryFn: ({ signal }) => inventJournalApi.lookups(signal),
    enabled: open,
  });
  // Sites and warehouses from the shared source the sales order uses.
  const siteWarehouse = useSiteWarehouseOptions(open);
  const codeName = (x: { code: string; name: string }) => ({
    value: x.code,
    label: x.name ? `${x.code} - ${x.name}` : x.code,
  });
  const names = useQuery({
    queryKey: ['inventory', 'journal-names', company],
    queryFn: ({ signal }) => inventJournalNameApi.list(signal),
    enabled: open,
  });
  // D365: a new journal defaults its name from the inventory parameters.
  const defaultName = lookups.data?.defaultJournalNames?.[kind.parameterKey] ?? '';
  const journalNames = (lookups.data?.journalNames ?? []).filter(
    (x) => x.journalType == null || x.journalType === kind.journalType
  );
  const nameFor = (values: Values) =>
    names.data?.find((x) => x.journalNameId === String(values.journalNameId ?? ''));
  const option = (rows: Array<{ code: string; description: string }>) =>
    rows.map((row) => ({
      value: row.code,
      label: row.description ? `${row.code} - ${row.description}` : row.code,
    }));

  const display = (
    name: string,
    text: string,
    column: number,
    valueGetter: (values: Values) => FastTabValue,
    group?: string,
    width: number = W.standard
  ) => ({
    name,
    label: text,
    type: 'display' as const,
    disabled: true,
    column,
    group,
    width,
    valueGetter,
  });

  const sections = useMemo<FastTabSection[]>(
    () => [
      {
        id: 'overview',
        title: create('overview', 'Overview'),
        columns: 3,
        defaultExpanded: overviewExpanded,
        fields: [
          {
            name: 'journalNameId',
            label: label('name', 'Name'),
            type: 'select',
            required: true,
            column: 1,
            width: W.standard,
            group: create('identification', 'Identification'),
            masterRoute: INVENTORY_ROUTE_PATHS.JOURNAL_NAMES,
            options: option(journalNames),
          },
          display('journalId', label('journal', 'Journal'), 2, () => '', undefined, W.short),
          {
            name: 'description',
            label: label('description', 'Description'),
            column: 2,
            width: W.wide,
          },
          {
            name: 'inventSiteId',
            label: label('site', 'Site'),
            type: 'select',
            column: 3,
            width: W.standard,
            group: create('storeInventory', 'Store inventory'),
            masterRoute: INVENTORY_ROUTE_PATHS.SITES,
            options: (siteWarehouse.data?.sites ?? []).map(codeName),
          },
          {
            name: 'inventLocationId',
            label: label('warehouse', 'Warehouse'),
            type: 'select',
            column: 3,
            width: W.standard,
            masterRoute: INVENTORY_ROUTE_PATHS.WAREHOUSES,
            // As on the sales order: only the chosen site's warehouses.
            optionsGetter: (values) =>
              (siteWarehouse.data?.warehouses ?? [])
                .filter((x) => Boolean(values.inventSiteId) && x.siteId === values.inventSiteId)
                .map(codeName),
          },
        ],
      },
      ...sectionsAfterOverview,
      {
        id: 'general',
        title: t('common.general', 'General'),
        columns: 3,
        fields: [
          display(
            'voucherSeries',
            create('voucherSeries', 'Voucher series'),
            1,
            (values) => nameFor(values)?.voucherNumberSequenceCode ?? '',
            create('voucher', 'Voucher')
          ),
          display('selectionBy', create('selectionBy', 'Selection by'), 2, () => ''),
          display(
            'newVoucherBy',
            create('newVoucherBy', 'New voucher by'),
            2,
            () => '',
            undefined,
            W.wide
          ),
          display(
            'detailLevel',
            create('detailLevel', 'Detail level'),
            3,
            (values) => (nameFor(values) ? t('inventJournalName.detail.detail', 'Detail') : ''),
            create('posting', 'Posting')
          ),
          {
            name: 'deleteLinesAfterPosting',
            label: create('deleteLinesAfterPosting', 'Delete lines after posting'),
            type: 'boolean',
            disabled: true,
            column: 3,
            valueGetter: (values) => Boolean(nameFor(values)?.deletePostedLines),
          },
          display(
            'offsetAccount',
            create('offsetAccount', 'Offset account'),
            3,
            () => '',
            undefined,
            W.wide
          ),
        ],
      },
      {
        id: 'setup',
        title: create('setup', 'Setup'),
        columns: 3,
        fields: [
          display(
            'reservation',
            create('reservation', 'Reservation'),
            1,
            (values) => (nameFor(values) ? t('common.none', 'None') : ''),
            create('inventory', 'Inventory')
          ),
          ...setupFields,
        ],
      },
    ],
    // label/create/nameFor only read t and the loaded data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      journalNames,
      lookups.data,
      names.data,
      siteWarehouse.data,
      overviewExpanded,
      sectionsAfterOverview,
      setupFields,
      t,
    ]
  );

  return (
    <FastTabsDrawer
      open={open}
      resetKey={`${company}:${kind.journalType}:${open}:${defaultName}`}
      title={create('title', 'Create inventory journal')}
      viewLabel={t('common.standardView', 'Standard view')}
      sections={sections}
      loading={lookups.isLoading || names.isLoading || siteWarehouse.isLoading || extraLoading}
      loadError={
        lookups.error || names.error || siteWarehouse.error || extraLoadError
          ? errorMessage(
              lookups.error ?? names.error ?? siteWarehouse.error ?? extraLoadError,
              t('errors.generic')
            )
          : null
      }
      onLoadRetry={() => {
        if (lookups.isError) void lookups.refetch();
        if (names.isError) void names.refetch();
        if (siteWarehouse.isError) void siteWarehouse.refetch();
        onExtraLoadRetry?.();
      }}
      retryLabel={t('common.retry', 'Retry')}
      initialValues={(): Values => ({
        journalNameId: defaultName,
        description: '',
        inventSiteId: '',
        inventLocationId: '',
        worker: '',
      })}
      onFieldChange={(name) => (name === 'inventSiteId' ? { inventLocationId: '' } : undefined)}
      validate={(values): Record<string, string> =>
        String(values.journalNameId ?? '').trim()
          ? {}
          : { journalNameId: t('validation.required', { field: label('name', 'Name') }) }
      }
      onSubmit={async (values) => {
        const journal = await inventJournalApi.create({
          journalNameId: String(values.journalNameId),
          description: String(values.description ?? ''),
          inventSiteId: String(values.inventSiteId ?? ''),
          inventLocationId: String(values.inventLocationId ?? ''),
          worker: Number(values.worker) || 0,
        });
        onCreated(journal);
      }}
      saveLabel={t('common.ok', 'OK')}
      cancelLabel={t('actions.cancel', 'Cancel')}
      closeLabel={t('actions.close', 'Close')}
      helpLabel={t('common.help', 'Help')}
      onCancel={onClose}
      yesLabel={t('common.yes', 'Yes')}
      noLabel={t('common.no', 'No')}
    />
  );
}
