import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FastTabsDrawer } from '@patterns/drawer-fast-tabs';
import type { FastTabSection, FastTabValue } from '@patterns/dialog-fast-tabs/FastTabsDialog';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { inventJournalApi, type InventJournal } from '../api/inventJournalApi';
import { inventJournalNameApi } from '../api/inventJournalNameApi';
import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';
import type { InventJournalKind } from './inventJournalKinds';

type Values = Record<string, FastTabValue>;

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
}: {
  kind: InventJournalKind;
  open: boolean;
  onClose: () => void;
  onCreated: (journal: InventJournal) => void;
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
  const yesNo = (value: boolean | undefined) =>
    value == null ? '' : value ? t('common.yes', 'Yes') : t('common.no', 'No');
  const option = (rows: Array<{ code: string; description: string }>) =>
    rows.map((row) => ({
      value: row.code,
      label: row.description ? `${row.code} - ${row.description}` : row.code,
    }));

  const sections = useMemo<FastTabSection[]>(
    () => [
      {
        id: 'overview',
        title: create('overview', 'Overview'),
        fields: [
          {
            name: 'journalNameId',
            label: label('name', 'Name'),
            type: 'select',
            required: true,
            masterRoute: INVENTORY_ROUTE_PATHS.JOURNAL_NAMES,
            options: option(journalNames),
          },
          {
            name: 'journalId',
            label: label('journal', 'Journal'),
            disabled: true,
            valueGetter: () => '',
          },
          { name: 'description', label: label('description', 'Description') },
          {
            name: 'inventSiteId',
            label: label('site', 'Site'),
            type: 'select',
            options: option(lookups.data?.sites ?? []),
          },
          {
            name: 'inventLocationId',
            label: label('warehouse', 'Warehouse'),
            type: 'select',
            options: option(lookups.data?.warehouses ?? []),
          },
        ],
      },
      {
        id: 'general',
        title: t('common.general', 'General'),
        fields: [
          {
            name: 'voucherSeries',
            label: create('voucherSeries', 'Voucher series'),
            type: 'display',
            disabled: true,
            valueGetter: (values) => nameFor(values)?.voucherNumberSequenceCode ?? '',
          },
          {
            name: 'selectionBy',
            label: create('selectionBy', 'Selection by'),
            type: 'display',
            disabled: true,
            valueGetter: () => '',
          },
          {
            name: 'newVoucherBy',
            label: create('newVoucherBy', 'New voucher by'),
            type: 'display',
            disabled: true,
            valueGetter: () => '',
          },
          {
            name: 'detailLevel',
            label: create('detailLevel', 'Detail level'),
            type: 'display',
            disabled: true,
            valueGetter: (values) =>
              nameFor(values) ? t('inventJournalName.detail.detail', 'Detail') : '',
          },
          {
            name: 'deleteLinesAfterPosting',
            label: create('deleteLinesAfterPosting', 'Delete lines after posting'),
            type: 'display',
            disabled: true,
            valueGetter: (values) => yesNo(nameFor(values)?.deletePostedLines),
          },
          {
            name: 'offsetAccount',
            label: create('offsetAccount', 'Offset account'),
            type: 'display',
            disabled: true,
            valueGetter: () => '',
          },
        ],
      },
      {
        id: 'setup',
        title: create('setup', 'Setup'),
        fields: [
          {
            name: 'reservation',
            label: create('reservation', 'Reservation'),
            type: 'display',
            disabled: true,
            valueGetter: (values) => (nameFor(values) ? t('common.none', 'None') : ''),
          },
        ],
      },
    ],
    // label/create/nameFor only read t and the loaded data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [journalNames, lookups.data, names.data, t]
  );

  return (
    <FastTabsDrawer
      open={open}
      resetKey={`${company}:${kind.journalType}:${open}:${defaultName}`}
      title={create('title', 'Create inventory journal')}
      viewLabel={t('common.standardView', 'Standard view')}
      sections={sections}
      loading={lookups.isLoading || names.isLoading}
      loadError={
        lookups.error instanceof Error
          ? lookups.error.message
          : names.error instanceof Error
            ? names.error.message
            : null
      }
      initialValues={(): Values => ({
        journalNameId: defaultName,
        description: '',
        inventSiteId: '',
        inventLocationId: '',
      })}
      onFieldChange={(name) => (name === 'inventSiteId' ? { inventLocationId: '' } : undefined)}
      validate={(values) =>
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
        });
        onCreated(journal);
      }}
      saveLabel={t('common.ok', 'OK')}
      cancelLabel={t('actions.cancel', 'Cancel')}
      closeLabel={t('actions.close', 'Close')}
      helpLabel={t('common.help', 'Help')}
      onCancel={onClose}
    />
  );
}
