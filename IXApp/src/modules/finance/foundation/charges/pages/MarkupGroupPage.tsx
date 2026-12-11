import React, { useMemo } from 'react';
import { errorMessageOrNull } from '@core/errors/errorMessage';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SimpleListPage, type EnterpriseListConfig } from '@patterns/simple-list/SimpleListPage';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { PERMISSIONS } from '@core/permissions/permissions';
import {
  MARKUP_GROUP_MODULE,
  markupGroupApi,
  type MarkupGroupModule,
  type MarkupGroupRecord,
} from '../api/markupGroupApi';

const MODULE_TITLE: Record<MarkupGroupModule, string> = {
  customer: 'Customer charges groups',
  vendor: 'Vendor charges groups',
  inventory: 'Item charge groups',
};

/**
 * D365 charges groups (MarkupGroup): Customer charges groups, Vendor charges groups and Item
 * charge groups are one table told apart by module, so one page serves all three. A customer,
 * vendor or released product names its group, and automatic charges can be set per group.
 */
export function MarkupGroupPage({ module }: { module: MarkupGroupModule }): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const queryClient = useQueryClient();
  const key = ['foundation', 'charges-groups', company] as const;
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => markupGroupApi.list(signal) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });
  const moduleType = MARKUP_GROUP_MODULE[module];
  const title = t(`chargesGroups.${module}.title`, MODULE_TITLE[module]);
  const rows = useMemo(
    () =>
      (query.data ?? [])
        .filter((row) => row.moduleType === moduleType)
        .sort((a, b) => a.groupId.localeCompare(b.groupId)),
    [moduleType, query.data]
  );

  const columns = useMemo<ColumnDef<MarkupGroupRecord>[]>(
    () => [
      {
        field: 'groupId',
        headerName: t('chargesGroups.group', 'Charges group'),
        width: 85,
        editable: true,
      },
      {
        field: 'txt',
        headerName: t('chargesGroups.description', 'Description'),
        width: 260,
        editable: true,
      },
    ],
    [t]
  );

  const config: EnterpriseListConfig<MarkupGroupRecord> = {
    recordTableName: 'MarkupGroup',
    getAuditRecordId: (row) => row.recId,
    contextLabel: title,
    searchMode: 'quick',
    crud: {
      editPermission: PERMISSIONS.MARKUP_TABLE_EDIT,
      newPermission: PERMISSIONS.MARKUP_TABLE_CREATE,
      deletePermission: PERMISSIONS.MARKUP_TABLE_DELETE,
      onDelete: async (selected) => {
        try {
          await Promise.all(selected.map((row) => markupGroupApi.delete(row)));
        } finally {
          await refresh();
        }
      },
    },
  };

  return (
    <SimpleListPage
      title={title}
      enterpriseConfig={config}
      dataSource={{
        type: 'controlled',
        rows,
        loading: query.isLoading,
        error: errorMessageOrNull(query.error),
        refresh: () => void query.refetch(),
      }}
      columns={columns}
      dataGridProps={{
        storageKey: `foundation.charges-groups.${module}`,
        masterForm: true,
        onNewRow: () => ({
          id: `new-${crypto.randomUUID()}`,
          recId: 0,
          moduleType,
          groupId: '',
          txt: '',
        }),
        onRowSave: async (values, isNew) => {
          const record = values as MarkupGroupRecord;
          const groupId = String(record.groupId ?? '').trim();
          if (!groupId)
            throw new Error(t('chargesGroups.groupRequired', 'Charges group is required.'));
          if (groupId.length > 10)
            throw new Error(t('chargesGroups.groupTooLong', 'At most 10 characters.'));
          const next = { ...record, groupId, txt: String(record.txt ?? ''), moduleType };
          if (isNew) await markupGroupApi.create(next);
          else await markupGroupApi.update(next);
          await refresh();
        },
      }}
    />
  );
}

export const CustMarkupGroupPage = () => <MarkupGroupPage module="customer" />;
export const VendMarkupGroupPage = () => <MarkupGroupPage module="vendor" />;
export const InventMarkupGroupPage = () => <MarkupGroupPage module="inventory" />;
