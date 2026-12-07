import React, { useState } from 'react';
import { Alert, Link, Stack } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { DetailValues, EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { ConfirmationDialog } from '@shared/components/dialogs/ConfirmationDialog';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../routes/generalLedgerRoutePaths';
import { mainAccountApi, type MainAccountRecord } from '../../main-account/api/mainAccountApi';
import { mainAccountCategoryApi } from '../../main-account-category/api/mainAccountCategoryApi';
import {
  ledgerChartOfAccountsApi,
  type LedgerChartOfAccountsRecord,
} from '../api/ledgerChartOfAccountsApi';

const MASK_PATTERN = /^[^\s]*$/;

const empty = (): LedgerChartOfAccountsRecord => ({
  id: `new-${crypto.randomUUID()}`,
  recId: 0,
  name: '',
  description: '',
  mainAccountFormatMask: '',
});

type AccountRow = MainAccountRecord & { categoryName: string };

/**
 * D365 General ledger > Chart of accounts > Accounts > Chart of accounts (LedgerChartOfAccounts).
 * The list holds the charts; the header edits name, description and the main account mask; the
 * Main accounts FastTab lists the chart's main accounts, and New / Edit open the Main accounts form
 * for this chart, as D365 does. A chart that a ledger uses or that has main accounts is not deleted.
 */
export function LedgerChartOfAccountsPage(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  return <LedgerChartOfAccountsContent key={company} company={company} />;
}

function LedgerChartOfAccountsContent({ company }: { company: string }): React.ReactElement {
  const { t } = useAppTranslation();
  const label = (key: string, fallback: string) => t(`ledgerChartOfAccounts.${key}`, fallback);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();
  const [selectedAccount, setSelectedAccount] = useState<AccountRow | null>(null);
  const [deleting, setDeleting] = useState<AccountRow | null>(null);
  const [deleteError, setDeleteError] = useState('');

  const accounts = useQuery({
    queryKey: ['chart-of-accounts-main-accounts', company],
    queryFn: ({ signal }) => mainAccountApi.list(signal),
  });
  const categories = useQuery({
    queryKey: ['main-account-categories', company],
    queryFn: ({ signal }) => mainAccountCategoryApi.list(signal),
  });
  const categoryName = (ref: number) =>
    (categories.data ?? []).find((row) => row.accountCategoryRef === ref)?.accountCategory ?? '';

  const canCreate = hasPermission(PERMISSIONS.MAIN_ACCOUNT_CREATE);
  const canEdit = hasPermission(PERMISSIONS.MAIN_ACCOUNT_EDIT);
  const canDelete = hasPermission(PERMISSIONS.MAIN_ACCOUNT_DELETE);

  const removeAccount = async () => {
    if (!deleting) return;
    try {
      await mainAccountApi.remove(deleting.id);
      setSelectedAccount(null);
      setDeleteError('');
      await queryClient.invalidateQueries({ queryKey: ['chart-of-accounts-main-accounts'] });
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : label('mainAccounts.deleteFailed', 'The main account could not be deleted.')
      );
    } finally {
      setDeleting(null);
    }
  };

  const columns: ColumnDef<AccountRow>[] = [
    {
      field: 'mainAccountId',
      headerName: 'ledgerChartOfAccounts.mainAccounts.mainAccount',
      width: 130,
      renderCell: ({ row }) => (
        <Link
          component="button"
          type="button"
          underline="hover"
          onClick={(event) => {
            event.stopPropagation();
            navigate(
              GENERAL_LEDGER_ROUTE_PATHS.mainAccountsForChart(row.ledgerChartOfAccounts, {
                account: row.id,
              })
            );
          }}
        >
          {row.mainAccountId}
        </Link>
      ),
    },
    { field: 'name', headerName: 'ledgerChartOfAccounts.mainAccounts.name', width: 240 },
    {
      field: 'type',
      headerName: 'ledgerChartOfAccounts.mainAccounts.mainAccountType',
      width: 180,
      valueGetter: ({ row }) => t(`mainAccount.types.${row.type}`),
    },
    {
      field: 'categoryName',
      headerName: 'ledgerChartOfAccounts.mainAccounts.mainAccountCategory',
      width: 200,
    },
  ];

  const config: EnterpriseListDetailsConfig<LedgerChartOfAccountsRecord> = {
    recordTableName: 'LedgerChartOfAccounts',
    filterStorageKey: 'ledger-chart-of-accounts',
    dataSource: {
      type: 'remote',
      key: `ledger-chart-of-accounts-${company}`,
      load: ledgerChartOfAccountsApi.list,
      create: ledgerChartOfAccountsApi.create,
      update: ledgerChartOfAccountsApi.update,
      delete: ledgerChartOfAccountsApi.delete,
    },
    createRecord: empty,
    getPrimaryText: (x) => x.name,
    getSecondaryText: (x) => x.description,
    matchesSearch: (x, q) =>
      `${x.name} ${x.description}`.toLowerCase().includes(q.trim().toLowerCase()),
    getValues: () => ({}) as DetailValues,
    setValues: (x) => x,
    headerFields: [
      {
        id: 'name',
        label: label('fields.chartOfAccounts', 'Charts of accounts'),
        getValue: (x) => x.name,
        setValue: (x, v) => ({ ...x, name: String(v ?? '') }),
      },
      {
        id: 'description',
        label: label('fields.description', 'Description'),
        getValue: (x) => x.description,
        setValue: (x, v) => ({ ...x, description: String(v ?? '') }),
      },
      {
        id: 'mainAccountFormatMask',
        label: label('fields.mainAccountMask', 'Main account mask'),
        getValue: (x) => x.mainAccountFormatMask,
        setValue: (x, v) => ({ ...x, mainAccountFormatMask: String(v ?? '') }),
      },
    ],
    sections: ({ record }) => {
      const rows: AccountRow[] = record.recId
        ? (accounts.data ?? [])
            .filter((row) => row.ledgerChartOfAccounts === record.recId)
            .sort((a, b) => a.mainAccountId.localeCompare(b.mainAccountId))
            .map((row) => ({ ...row, categoryName: categoryName(row.accountCategoryRef) }))
        : [];
      const current = rows.find((row) => row.id === selectedAccount?.id) ?? null;
      return [
        {
          id: 'main-accounts',
          title: label('sections.mainAccounts', 'Main accounts'),
          defaultExpanded: true,
          commands: [
            {
              id: 'new',
              label: t('common.new', 'New'),
              disabled: !record.recId || !canCreate,
              onClick: () =>
                navigate(
                  GENERAL_LEDGER_ROUTE_PATHS.mainAccountsForChart(record.recId, { mode: 'new' })
                ),
            },
            {
              id: 'new-from-template',
              label: label('commands.newFromTemplate', 'New from template'),
              items: [
                {
                  id: 'template',
                  label: label('commands.newFromTemplate', 'New from template'),
                  disabled: true,
                },
              ],
              tooltip: label(
                'hints.templates',
                'Main account templates are not available in this system.'
              ),
            },
            {
              id: 'edit',
              label: t('common.edit', 'Edit'),
              disabled: !current || !canEdit,
              onClick: () =>
                current &&
                navigate(
                  GENERAL_LEDGER_ROUTE_PATHS.mainAccountsForChart(record.recId, {
                    account: current.id,
                  })
                ),
            },
            {
              id: 'delete',
              label: t('common.delete', 'Delete'),
              disabled: !current || !canDelete,
              onClick: () => current && setDeleting(current),
            },
          ],
          content: (
            <Stack spacing={1}>
              {accounts.isError && (
                <Alert severity="error">
                  {accounts.error?.message ??
                    label('mainAccounts.loadFailed', 'Unable to load the main accounts.')}
                </Alert>
              )}
              {deleteError && <Alert severity="error">{deleteError}</Alert>}
              <DataGrid<AccountRow>
                rows={rows}
                columns={columns}
                height={560}
                loading={accounts.isLoading}
                getRowId={(row) => row.id}
                onRowClick={(row) => setSelectedAccount(row)}
                rowHeight={27}
                hideAddRowButton
                hideInlineEditActions
                storageKey="ledger-chart-of-accounts.main-accounts"
              />
            </Stack>
          ),
        },
      ];
    },
    commands: [
      {
        id: 'automatic-account-type-selection',
        label: label('commands.automaticAccountTypeSelection', 'Automatic account type selection'),
        disabled: true,
      },
    ],
    permissions: {
      view: PERMISSIONS.MAIN_ACCOUNT_VIEW,
      create: PERMISSIONS.MAIN_ACCOUNT_CREATE,
      edit: PERMISSIONS.MAIN_ACCOUNT_EDIT,
      delete: PERMISSIONS.MAIN_ACCOUNT_DELETE,
    },
    validate: (x) => ({
      ...(!x.name.trim()
        ? { name: label('validation.nameRequired', 'Chart of accounts is required.') }
        : x.name.trim().length > 60
          ? { name: label('validation.tooLong60', 'At most 60 characters.') }
          : {}),
      ...(x.description.length > 60
        ? { description: label('validation.tooLong60', 'At most 60 characters.') }
        : {}),
      ...(x.mainAccountFormatMask.length > 20
        ? { mainAccountFormatMask: label('validation.maskTooLong', 'At most 20 characters.') }
        : !MASK_PATTERN.test(x.mainAccountFormatMask)
          ? {
              mainAccountFormatMask: label(
                'validation.maskSpaces',
                'The main account mask cannot contain spaces.'
              ),
            }
          : {}),
    }),
    advancedFilter: {
      fieldLabel: label('fields.chartOfAccounts', 'Charts of accounts'),
      getValue: (x) => x.name,
      matches: (x, v) => x.name.toLowerCase().includes(v.toLowerCase()),
    },
    presentation: { mode: 'list', listWidth: 232, listResizable: true },
  };

  return (
    <>
      <ListDetailsPage
        variant="enterprise"
        title={label('title', 'Charts of accounts - all')}
        config={config}
      />
      <ConfirmationDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => void removeAccount()}
        severity="warning"
        title={label('mainAccounts.deleteTitle', 'Delete main account')}
        message={t('ledgerChartOfAccounts.mainAccounts.deleteMessage', {
          defaultValue: 'Delete main account {{account}}?',
          account: deleting?.mainAccountId ?? '',
        })}
        confirmLabel={t('common.delete', 'Delete')}
        cancelLabel={t('common.cancel', 'Cancel')}
      />
    </>
  );
}
