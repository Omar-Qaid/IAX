import React from 'react';
import { Alert, Button, Checkbox, Stack } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { AppActionDrawer } from '@shared/components/dialogs/AppActionDrawer';
import { ConfirmationDialog } from '@shared/components/dialogs/ConfirmationDialog';
import { ErrorState } from '@shared/components/feedback/ErrorState';
import { LoadingState } from '@shared/components/feedback/LoadingState';
import {
  mainAccountCategoryApi,
  type MainAccountCategoryLink,
  type MainAccountCategoryRecord,
} from '../api/mainAccountCategoryApi';

export interface LinkMainAccountsDrawerProps {
  open: boolean;
  category: MainAccountCategoryRecord;
  canEdit: boolean;
  onClose: () => void;
}

type Row = MainAccountCategoryLink & { id: string };

/** Queries that show a main account's category and must reload after linking. */
const DEPENDENT_QUERY_KEYS = ['main-account-category-links', 'list-details'];

/**
 * D365 "Link main accounts - account category: %1": every main account of the company with a
 * Linked check box. OK links exactly the checked accounts to the category; an account that used
 * another category moves to this one, and an unchecked account loses this category.
 */
export function LinkMainAccountsDrawer(
  props: LinkMainAccountsDrawerProps
): React.ReactElement | null {
  const company = useCompanyStore((state) => state.currentCompany);
  if (!props.open) return null;
  return (
    <LinkMainAccountsContent
      key={`${company}:${props.category.recId}`}
      {...props}
      company={company}
    />
  );
}

function LinkMainAccountsContent({
  category,
  canEdit,
  onClose,
  company,
}: LinkMainAccountsDrawerProps & { company: string }): React.ReactElement {
  const { t } = useAppTranslation();
  const queryClient = useQueryClient();
  const [checked, setChecked] = React.useState<Set<number> | null>(null);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState('');
  const query = useQuery({
    queryKey: ['main-account-category-links', company, category.recId],
    queryFn: ({ signal }) => mainAccountCategoryApi.mainAccounts(category.recId, signal),
  });
  const rows: Row[] = (query.data ?? []).map((row) => ({ ...row, id: String(row.recId) }));
  const selected = checked ?? new Set(rows.filter((row) => row.linked).map((row) => row.recId));
  const editable = canEdit && !category.closed && !saving;
  const moved = rows.filter(
    (row) =>
      selected.has(row.recId) &&
      row.accountCategoryRef !== 0 &&
      row.accountCategoryRef !== category.accountCategoryRef
  );
  const changed = rows.some((row) => row.linked !== selected.has(row.recId));

  const toggle = (row: Row) => {
    const next = new Set(selected);
    if (next.has(row.recId)) next.delete(row.recId);
    else next.add(row.recId);
    setChecked(next);
    setSaveError('');
  };

  const save = async () => {
    setConfirmOpen(false);
    setSaving(true);
    setSaveError('');
    try {
      await mainAccountCategoryApi.linkMainAccounts(category.recId, [...selected]);
      await queryClient.invalidateQueries({
        predicate: (entry) => DEPENDENT_QUERY_KEYS.includes(String(entry.queryKey[0])),
      });
      onClose();
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : t('mainAccountCategory.link.saveFailed', 'The main accounts could not be linked.')
      );
    } finally {
      setSaving(false);
    }
  };

  const columns: ColumnDef<Row>[] = [
    {
      field: 'linked',
      headerName: 'mainAccountCategory.link.linked',
      width: 80,
      sortable: false,
      filterable: false,
      renderCell: ({ row }) => (
        <Checkbox
          size="small"
          checked={selected.has(row.recId)}
          disabled={!editable}
          onClick={(event) => event.stopPropagation()}
          onChange={() => toggle(row)}
          slotProps={{
            input: {
              'aria-label': `${t('mainAccountCategory.link.linked', 'Linked')} ${row.mainAccountId}`,
            },
          }}
        />
      ),
    },
    {
      preview: { entity: 'mainAccount' },
      field: 'mainAccountId',
      headerName: 'mainAccountCategory.link.mainAccount',
      width: 140,
    },
    { field: 'name', headerName: 'mainAccountCategory.link.name', width: 220 },
    {
      field: 'type',
      headerName: 'mainAccountCategory.fields.accountType',
      width: 130,
      valueGetter: ({ row }) => t(`mainAccount.types.${row.type}`),
    },
    {
      field: 'accountCategory',
      headerName: 'mainAccountCategory.link.currentCategory',
      width: 170,
      valueGetter: ({ row }) => row.accountCategory ?? '',
    },
  ];

  return (
    <AppActionDrawer
      open
      onClose={onClose}
      busy={saving}
      width={760}
      viewLabel={t('common.standardView', 'Standard view')}
      title={t('mainAccountCategory.link.title', {
        defaultValue: 'Link main accounts - account category: {{category}}',
        category: category.accountCategory,
      })}
      actions={
        <Stack direction="row" spacing={1}>
          <Button
            variant="contained"
            disabled={!editable || !changed || query.isLoading}
            onClick={() => (moved.length ? setConfirmOpen(true) : void save())}
          >
            {t('common.ok', 'OK')}
          </Button>
          <Button variant="outlined" onClick={onClose} disabled={saving}>
            {t('common.cancel', 'Cancel')}
          </Button>
        </Stack>
      }
    >
      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState
          message={
            query.error?.message ??
            t('mainAccountCategory.link.loadFailed', 'Unable to load the main accounts.')
          }
          onRetry={() => void query.refetch()}
        />
      ) : (
        <Stack spacing={1.5} sx={{ pt: 1 }}>
          {category.closed && (
            <Alert severity="warning">
              {t(
                'mainAccountCategory.link.closed',
                'This category is closed. Main accounts cannot be linked to it.'
              )}
            </Alert>
          )}
          <DataGrid<Row>
            rows={rows}
            columns={columns}
            height={460}
            getRowId={(row) => row.id}
            onRowClick={(row) => editable && toggle(row)}
            rowHeight={31}
            hideAddRowButton
            hideInlineEditActions
            storageKey="main-account-category.link-main-accounts"
          />
          {saveError && <Alert severity="error">{saveError}</Alert>}
        </Stack>
      )}
      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void save()}
        severity="warning"
        title={t('mainAccountCategory.link.title', {
          defaultValue: 'Link main accounts - account category: {{category}}',
          category: category.accountCategory,
        })}
        message={t('mainAccountCategory.link.confirmMove', {
          defaultValue:
            'Main accounts {{accounts}} are linked to another category. Do you want to link them to {{category}}?',
          accounts: moved.map((row) => row.mainAccountId).join(', '),
          category: category.accountCategory,
        })}
        confirmLabel={t('common.yes', 'Yes')}
        cancelLabel={t('common.no', 'No')}
      />
    </AppActionDrawer>
  );
}
