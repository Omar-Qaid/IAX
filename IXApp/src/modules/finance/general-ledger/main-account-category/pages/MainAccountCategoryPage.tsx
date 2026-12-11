import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { ConfirmationDialog } from '@shared/components/dialogs/ConfirmationDialog';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import {
  mainAccountCategoryApi,
  type MainAccountCategoryRecord,
} from '../api/mainAccountCategoryApi';
import { LinkMainAccountsDrawer } from '../components/LinkMainAccountsDrawer';

const empty = (): MainAccountCategoryRecord => ({
  id: `new-${crypto.randomUUID()}`,
  recId: 0,
  accountCategory: '',
  description: '',
  accountCategoryRef: 0,
  accountCategoryDisplayOrder: 0,
  accountType: 1,
  closed: false,
});

/** MainAccountCategory is an editable grid; its reference ID remains server-owned. */
export function MainAccountCategoryPage(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  return <CategoryGrid key={company} company={company} />;
}

function CategoryGrid({ company }: { company: string }): React.ReactElement {
  const pendingConfirmation = React.useRef<((confirmed: boolean) => void) | null>(null);
  React.useEffect(() => () => pendingConfirmation.current?.(false), []);
  const { t } = useAppTranslation();
  const { hasPermission } = useAuth();
  const cache = useQueryClient();
  const key = ['main-account-categories', company];
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => mainAccountCategoryApi.list(signal),
  });
  const refresh = () => cache.invalidateQueries({ queryKey: key });
  const [linking, setLinking] = React.useState<MainAccountCategoryRecord | null>(null);
  const [warning, setWarning] = React.useState<{
    accounts: string[];
    resolve: (ok: boolean) => void;
  } | null>(null);
  const rows = React.useMemo(
    () =>
      [...(query.data ?? [])].sort(
        (a, b) =>
          a.accountCategoryDisplayOrder - b.accountCategoryDisplayOrder ||
          a.accountCategory.localeCompare(b.accountCategory)
      ),
    [query.data]
  );
  const canEdit = hasPermission(PERMISSIONS.MAIN_ACCOUNT_EDIT);
  const canCreate = hasPermission(PERMISSIONS.MAIN_ACCOUNT_CREATE);
  const field = (name: string, fallback: string) =>
    t(`mainAccountCategory.fields.${name}`, fallback);
  const columns: ColumnDef<MainAccountCategoryRecord>[] = [
    {
      field: 'accountCategoryDisplayOrder',
      headerName: field('displayOrder', 'Display order'),
      width: 80,
      type: 'number',
      editable: true,
    },
    {
      field: 'accountCategory',
      headerName: field('accountCategory', 'Main account category'),
      width: 135,
      editable: true,
    },
    {
      field: 'description',
      headerName: field('description', 'Description'),
      width: 185,
      editable: true,
    },
    {
      field: 'accountType',
      headerName: field('accountType', 'Main account type'),
      width: 185,
      editable: true,
      type: 'singleSelect',
      valueOptions: [1, 2, 3, 4, 5].map((value) => ({
        value,
        label: t(`mainAccount.types.${value}`),
      })),
    },
    {
      field: 'closed',
      headerName: field('closed', 'Closed'),
      width: 90,
      editable: true,
      type: 'boolean',
    },
  ];
  const save = async (values: Partial<MainAccountCategoryRecord>, isNew: boolean) => {
    if (!(isNew ? canCreate : canEdit)) throw new Error(t('partyBalance.accessDenied'));
    const record = {
      ...empty(),
      ...values,
      accountCategory: String(values.accountCategory ?? '')
        .trim()
        .toUpperCase(),
      description: String(values.description ?? '').trim(),
      accountType: Number(values.accountType) || 1,
    };
    if (!record.accountCategory)
      throw new Error(
        t('mainAccountCategory.validation.categoryRequired', 'Main account category is required.')
      );
    if (record.accountCategory.length > 20)
      throw new Error(
        t('mainAccountCategory.validation.categoryTooLong', 'At most 20 characters.')
      );
    if (!record.description)
      throw new Error(
        t('mainAccountCategory.validation.descriptionRequired', 'Description is required.')
      );
    if (record.description.length > 60)
      throw new Error(
        t('mainAccountCategory.validation.descriptionTooLong', 'At most 60 characters.')
      );
    if (!isNew && record.closed && !rows.find((row) => row.recId === record.recId)?.closed) {
      // A failed lookup must not silently bypass the linked-account warning.
      const accounts = (await mainAccountCategoryApi.mainAccounts(record.recId))
        .filter((row) => row.linked)
        .map((row) => row.mainAccountId);
      if (accounts.length) {
        const confirmed = await new Promise<boolean>((resolve) => {
          pendingConfirmation.current = resolve;
          setWarning({ accounts, resolve });
        });
        if (!confirmed) throw new Error(t('common.cancelled', 'Cancelled'));
      }
    }
    if (isNew) await mainAccountCategoryApi.create(record);
    else await mainAccountCategoryApi.update(record);
    await refresh();
  };
  const closeWarning = (confirmed: boolean) => {
    warning?.resolve(confirmed);
    pendingConfirmation.current = null;
    setWarning(null);
  };
  return (
    <>
      <SimpleListPage<MainAccountCategoryRecord>
        title={t('mainAccountCategory.title', 'Main account categories')}
        recordTableName="MainAccountCategory"
        enterpriseConfig={{
          titleIsView: true,
          getAuditRecordId: (row) => row.recId,
          crud: {
            newPermission: PERMISSIONS.MAIN_ACCOUNT_CREATE,
            editPermission: PERMISSIONS.MAIN_ACCOUNT_EDIT,
            deletePermission: PERMISSIONS.MAIN_ACCOUNT_DELETE,
            onDelete: async (selected) => {
              try {
                await Promise.all(selected.map(mainAccountCategoryApi.delete));
              } finally {
                await refresh();
              }
            },
          },
          getCommands: (row) => [
            {
              id: 'link-main-accounts',
              label: t('mainAccountCategory.commands.linkMainAccounts', 'Link main accounts'),
              disabled: !row?.recId || row.closed,
              requiresSelection: true,
              onClick: () => row && setLinking(row),
            },
          ],
        }}
        columns={columns}
        dataSource={{
          type: 'controlled',
          rows,
          loading: query.isFetching,
          error: query.error?.message,
          refresh: () => void query.refetch(),
        }}
        dataGridProps={{
          storageKey: 'general-ledger.main-account-categories',
          masterForm: true,
          showCellBorders: false,
          showColumnBorders: false,
          hideSidebar: true,
          hideFooter: true,
          onNewRow: empty,
          onRowSave: save,
        }}
      />
      {linking && (
        <LinkMainAccountsDrawer
          open
          category={linking}
          canEdit={canEdit}
          onClose={() => setLinking(null)}
        />
      )}
      <ConfirmationDialog
        open={Boolean(warning)}
        onClose={() => closeWarning(false)}
        onConfirm={() => closeWarning(true)}
        severity="warning"
        title={t('mainAccountCategory.closeWarning.title', 'Close main account category')}
        message={t('mainAccountCategory.closeWarning.message', {
          defaultValue:
            'This category is linked to main accounts {{accounts}}. After it is closed, it cannot be linked to main accounts. Do you want to continue?',
          accounts: warning?.accounts.join(', ') ?? '',
        })}
        confirmLabel={t('mainAccountCategory.closeWarning.continue', 'Continue')}
        cancelLabel={t('common.cancel', 'Cancel')}
      />
    </>
  );
}
