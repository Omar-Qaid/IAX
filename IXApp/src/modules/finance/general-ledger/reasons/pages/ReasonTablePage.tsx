import React, { useMemo } from 'react';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { DetailValues, EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { reasonTableApi, type ReasonTableRecord } from '../api/reasonTableApi';

const empty = (): ReasonTableRecord => ({
  id: `new-${crypto.randomUUID()}`,
  recId: 0,
  reason: '',
  description: '',
  ledger: true,
  cust: false,
  vend: false,
  bank: false,
});

/** D365 General ledger > Setup > Financial reasons (ReasonTable). */
export function ReasonTablePage(): React.ReactElement {
  const { t } = useAppTranslation();
  const config = useMemo<EnterpriseListDetailsConfig<ReasonTableRecord>>(
    () => ({
      recordTableName: 'ReasonTable',
      dataSource: {
        type: 'remote',
        key: 'financial-reasons',
        load: reasonTableApi.list,
        create: reasonTableApi.create,
        update: reasonTableApi.update,
        delete: reasonTableApi.delete,
      },
      createRecord: empty,
      getPrimaryText: (x) => x.reason,
      getSecondaryText: (x) => x.description,
      matchesSearch: (x, q) =>
        `${x.reason} ${x.description}`.toLowerCase().includes(q.trim().toLowerCase()),
      getValues: (x) =>
        ({
          description: x.description,
          ledger: x.ledger,
          cust: x.cust,
          vend: x.vend,
          bank: x.bank,
        }) as DetailValues,
      setValues: (x, v) => ({
        ...x,
        description: String(v.description ?? ''),
        ledger: v.ledger === true,
        cust: v.cust === true,
        vend: v.vend === true,
        bank: v.bank === true,
      }),
      headerFields: [
        {
          id: 'reason',
          label: t('financialReasons.reason', 'Reason code'),
          getValue: (x) => x.reason,
          setValue: (x, v) => ({ ...x, reason: String(v).trim().toUpperCase() }),
        },
      ],
      sections: () => [
        {
          id: 'general',
          title: t('common.general', 'General'),
          defaultExpanded: true,
          groups: [
            {
              id: 'description',
              fields: [
                {
                  name: 'description',
                  label: t('financialReasons.description', 'Description'),
                  type: 'text',
                },
              ],
            },
            {
              id: 'usage',
              title: t('financialReasons.usage', 'USED FOR'),
              fields: [
                { name: 'ledger', label: t('financialReasons.ledger', 'General ledger'), type: 'boolean' },
                { name: 'cust', label: t('financialReasons.cust', 'Customer'), type: 'boolean' },
                { name: 'vend', label: t('financialReasons.vend', 'Vendor'), type: 'boolean' },
                { name: 'bank', label: t('financialReasons.bank', 'Bank'), type: 'boolean' },
              ],
            },
          ],
        },
      ],
      permissions: {
        view: PERMISSIONS.LEDGER_JOURNAL_VIEW,
        create: PERMISSIONS.LEDGER_JOURNAL_CREATE,
        edit: PERMISSIONS.LEDGER_JOURNAL_EDIT,
        delete: PERMISSIONS.LEDGER_JOURNAL_DELETE,
      },
      validate: (x) => ({
        ...(!x.reason.trim()
          ? { reason: t('financialReasons.reasonRequired', 'Reason code is required.') }
          : {}),
        ...(x.reason.trim().length > 10
          ? { reason: t('financialReasons.reasonTooLong', 'At most 10 characters.') }
          : {}),
        ...(x.description.length > 60
          ? { description: t('financialReasons.descriptionTooLong', 'At most 60 characters.') }
          : {}),
      }),
      advancedFilter: {
        fieldLabel: t('financialReasons.reason', 'Reason code'),
        getValue: (x) => x.reason,
        matches: (x, v) => x.reason.toLowerCase().includes(v.toLowerCase()),
      },
      presentation: { mode: 'list', listWidth: 270, listResizable: true },
    }),
    [t]
  );
  return (
    <ListDetailsPage
      variant="enterprise"
      title={t('financialReasons.title', 'Financial reasons')}
      config={config}
    />
  );
}
