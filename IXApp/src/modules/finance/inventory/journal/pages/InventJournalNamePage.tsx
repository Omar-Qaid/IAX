import { ADMINISTRATION_ROUTE_PATHS } from '@core/routing/administrationRoutePaths';
import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { DetailValues, EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { crudPermissions } from '@core/permissions/crudPermissions';
import { inventJournalNameApi, type InventJournalNameRecord } from '../api/inventJournalNameApi';

const emptyRecord = (): InventJournalNameRecord => ({
  id: `new-${crypto.randomUUID()}`,
  recId: 0,
  journalNameId: '',
  description: '',
  journalType: 0,
  voucherNumberSequenceTable: 0,
  voucherNumberSequenceCode: '',
  detailSummary: 0,
  deletePostedLines: false,
  reservation: 0,
});

/**
 * Controls of the D365 form that basic inventory journals do not store (voucher allocation rules,
 * blocking, approval workflow, Commerce). They show D365's default, read-only.
 */
const unstoredDefaults: DetailValues = {
  voucherDraw: 'posting',
  voucherChange: 'changeDate',
  offsetAccount: '',
  blockingUserGroup: '',
  countingStatusRegistrationPolicy: 'standard',
  workflowApproval: false,
  workflow: '',
  posAdjustmentType: 'in',
};

/** D365 Inventory management > Setup > Journal names > Inventory. */
export function InventJournalNamePage(): React.ReactElement {
  const { t } = useAppTranslation();
  const lookups = useQuery({
    queryKey: ['inventory-journal-name-lookups'],
    queryFn: ({ signal }) => inventJournalNameApi.lookups(signal),
  });
  const journalTypeOptions = [
    { value: '0', label: t('inventJournalName.types.movement', 'Movement') },
    { value: '1', label: t('inventJournalName.types.adjustment', 'Inventory adjustment') },
    { value: '2', label: t('inventJournalName.types.counting', 'Counting') },
    { value: '3', label: t('inventJournalName.types.transfer', 'Transfer') },
  ];
  const config = useMemo<EnterpriseListDetailsConfig<InventJournalNameRecord>>(
    () => ({
      recordTableName: 'InventJournalName',
      dataSource: {
        type: 'remote',
        key: 'inventory-journal-names',
        load: inventJournalNameApi.list,
        create: inventJournalNameApi.create,
        update: inventJournalNameApi.update,
        delete: inventJournalNameApi.delete,
      },
      createRecord: emptyRecord,
      getPrimaryText: (x) => x.journalNameId,
      getSecondaryText: (x) => x.description,
      matchesSearch: (x, query) =>
        `${x.journalNameId} ${x.description}`.toLowerCase().includes(query.toLowerCase()),
      getValues: (x): DetailValues => ({
        ...unstoredDefaults,
        voucherNumberSequenceTable: String(x.voucherNumberSequenceTable),
        detailSummary: String(x.detailSummary),
        deletePostedLines: x.deletePostedLines,
        reservation: String(x.reservation),
      }),
      setValues: (x, values) => ({
        ...x,
        voucherNumberSequenceTable: Number(values.voucherNumberSequenceTable) || 0,
        detailSummary: Number(values.detailSummary) || 0,
        deletePostedLines: values.deletePostedLines === true,
        reservation: Number(values.reservation) || 0,
      }),
      headerFields: [
        {
          id: 'journalNameId',
          label: t('inventJournalName.fields.id', 'Name'),
          getValue: (x) => x.journalNameId,
          setValue: (x, value) => ({ ...x, journalNameId: String(value).toUpperCase() }),
        },
        {
          id: 'description',
          label: t('inventJournalName.fields.description', 'Description'),
          getValue: (x) => x.description,
          setValue: (x, value) => ({ ...x, description: String(value) }),
        },
        {
          id: 'journalType',
          label: t('inventJournalName.fields.type', 'Journal type'),
          type: 'select',
          options: journalTypeOptions,
          getValue: (x) => String(x.journalType),
          setValue: (x, value) => ({ ...x, journalType: Number(value) || 0 }),
        },
      ],
      sections: [
        {
          id: 'general',
          title: t('common.general', 'General'),
          defaultExpanded: true,
          columns: 6,
          groups: [
            {
              id: 'voucher',
              title: t('inventJournalName.groups.voucher', 'Voucher'),
              fields: [
                {
                  name: 'voucherNumberSequenceTable',
                  label: t('inventJournalName.fields.voucherSequence', 'Voucher series'),
                  type: 'select',
                  masterRoute: ADMINISTRATION_ROUTE_PATHS.NUMBER_SEQUENCES,
                  options: [
                    { value: '0', label: '' },
                    ...(lookups.data?.numberSequences ?? []).map((x) => ({
                      value: String(x.recId),
                      label: x.numberSequence,
                    })),
                  ],
                },
                {
                  name: 'voucherDraw',
                  label: t('inventJournalName.fields.voucherDraw', 'Selection by'),
                  type: 'select',
                  options: [
                    { value: 'posting', label: t('inventJournalName.options.posting', 'Posting') },
                  ],
                  disabled: true,
                },
                {
                  name: 'voucherChange',
                  label: t('inventJournalName.fields.voucherChange', 'New voucher by'),
                  type: 'select',
                  options: [
                    {
                      value: 'changeDate',
                      label: t('inventJournalName.options.changeDate', 'Change date'),
                    },
                  ],
                  disabled: true,
                },
              ],
            },
            {
              id: 'posting',
              title: t('inventJournalName.groups.posting', 'Posting'),
              fields: [
                {
                  name: 'detailSummary',
                  label: t('inventJournalName.fields.detailSummary', 'Detail level'),
                  type: 'select',
                  options: [{ value: '0', label: t('inventJournalName.detail.detail', 'Details') }],
                  disabled: true,
                },
                {
                  name: 'deletePostedLines',
                  label: t(
                    'inventJournalName.fields.deletePostedLines',
                    'Delete lines after posting'
                  ),
                  type: 'boolean',
                  disabled: true,
                },
                {
                  name: 'offsetAccount',
                  label: t('inventJournalName.fields.offsetAccount', 'Offset account'),
                  type: 'text',
                  // D365 uses it only for inventory adjustment journals of project items.
                  disabled: true,
                },
              ],
            },
            {
              id: 'inventory',
              title: t('inventJournalName.groups.inventory', 'Inventory'),
              fields: [
                {
                  name: 'reservation',
                  label: t('inventJournalName.fields.reservation', 'Reservation'),
                  type: 'select',
                  options: [{ value: '0', label: t('inventJournalName.options.manual', 'Manual') }],
                  disabled: true,
                },
                {
                  name: 'blockingUserGroup',
                  label: t('inventJournalName.fields.blockingUserGroup', 'Private for user group'),
                  type: 'text',
                  disabled: true,
                  sectionTitle: t('inventJournalName.groups.blocking', 'Blocking'),
                },
              ],
            },
            {
              id: 'counting',
              title: t('inventJournalName.groups.counting', 'Counting'),
              fields: [
                {
                  name: 'countingStatusRegistrationPolicy',
                  label: t(
                    'inventJournalName.fields.countingStatusPolicy',
                    'Counting status registration policy'
                  ),
                  type: 'select',
                  options: [
                    {
                      value: 'standard',
                      label: t(
                        'inventJournalName.options.countingStatusStandard',
                        'Enable counting status registration'
                      ),
                    },
                  ],
                  disabled: true,
                },
              ],
            },
            {
              id: 'approval',
              title: t('inventJournalName.groups.approval', 'Approval workflow'),
              fields: [
                {
                  name: 'workflowApproval',
                  label: t('inventJournalName.fields.workflowApproval', 'Approval workflow'),
                  type: 'boolean',
                  disabled: true,
                },
                {
                  name: 'workflow',
                  label: t('inventJournalName.fields.workflow', 'Workflow'),
                  type: 'text',
                  disabled: true,
                },
              ],
            },
            {
              id: 'commerce',
              title: t('inventJournalName.groups.commerce', 'Commerce'),
              fields: [
                {
                  name: 'posAdjustmentType',
                  label: t('inventJournalName.fields.posAdjustmentType', 'POS adjustment type'),
                  type: 'select',
                  options: [{ value: 'in', label: t('inventJournalName.options.in', 'In') }],
                  disabled: true,
                },
              ],
            },
          ],
        },
      ],
      permissions: crudPermissions('INVENTORY_TRANSACTION'),
      validate: (x) => ({
        ...(!x.journalNameId.trim()
          ? {
              journalNameId: t('validation.required', {
                field: t('inventJournalName.fields.id', 'Name'),
              }),
            }
          : {}),
        ...(!x.description.trim()
          ? {
              description: t('validation.required', {
                field: t('inventJournalName.fields.description', 'Description'),
              }),
            }
          : {}),
        ...(x.voucherNumberSequenceTable <= 0
          ? { voucherNumberSequenceTable: 'A voucher number sequence is required.' }
          : {}),
        ...(x.detailSummary !== 0 || x.deletePostedLines || x.reservation !== 0
          ? {
              detailSummary:
                'Basic journals require detail posting, retained lines, and no automatic reservation.',
            }
          : {}),
      }),
      presentation: { mode: 'list', listWidth: 275, listResizable: true },
    }),
    // journalTypeOptions only reads t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lookups.data, t]
  );
  return (
    <ListDetailsPage
      variant="enterprise"
      title={t('inventJournalName.title', 'Inventory journal names')}
      config={config}
    />
  );
}
