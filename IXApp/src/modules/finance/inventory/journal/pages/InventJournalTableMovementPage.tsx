import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { SimpleListPage, type EnterpriseListConfig } from '@patterns/simple-list/SimpleListPage';
import { ListInfoValue } from '@patterns/simple-list/ListInfoValue';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useNotifications } from '@shared/hooks/useNotifications';
import { inventJournalApi, type InventJournal } from '../api/inventJournalApi';
import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';
import { MovementJournalCreateDialog } from '../components/MovementJournalCreateDialog';

/** D365 InventJournalType::Movement. */
const MOVEMENT = 0;

interface MovementJournalRow {
  id: string;
  recId: number;
  journalId: string;
  journalNameId: string;
  description: string;
  numOfLines: number;
  posted: boolean;
  postedLabel: string;
  inventSiteId: string;
  inventLocationId: string;
}

/** D365 Inventory management > Journal entries > Items > Movement (InventJournalTable, type Movement). */
export function InventJournalTableMovementPage(): React.ReactElement {
  const { t } = useAppTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const company = useCompanyStore((state) => state.currentCompany);
  const { notifySuccess, notifyError } = useNotifications();
  const [creating, setCreating] = useState(false);
  const queryKey = ['inventory-journals', 'movement', company];
  const journals = useQuery({
    queryKey,
    queryFn: ({ signal }) => inventJournalApi.list(signal),
  });

  const yesNo = (value: boolean) => (value ? t('common.yes', 'Yes') : t('common.no', 'No'));
  const rows = useMemo<MovementJournalRow[]>(
    () =>
      (journals.data ?? [])
        .filter((x: InventJournal) => x.journalType === MOVEMENT)
        .map((x) => ({
          id: x.journalId,
          recId: x.recId,
          journalId: x.journalId,
          journalNameId: x.journalNameId,
          description: x.description,
          numOfLines: x.numOfLines,
          posted: x.posted,
          postedLabel: x.posted ? t('common.yes', 'Yes') : '',
          inventSiteId: x.inventSiteId,
          inventLocationId: x.inventLocationId,
        })),
    [journals.data, t]
  );

  const label = (key: string, fallback: string) =>
    t(`inventJournalMovement.fields.${key}`, fallback);
  const columns = useMemo<ColumnDef<MovementJournalRow>[]>(
    () => [
      {
        field: 'journalId',
        headerName: 'inventJournalMovement.fields.journal',
        width: 150,
        pinned: 'left',
        getDetailHref: (row) => INVENTORY_ROUTE_PATHS.movementJournal(row.journalId),
      },
      {
        field: 'journalNameId',
        headerName: 'inventJournalMovement.fields.name',
        width: 150,
        getDetailHref: () => INVENTORY_ROUTE_PATHS.JOURNAL_NAMES,
      },
      {
        field: 'description',
        headerName: 'inventJournalMovement.fields.description',
        minWidth: 260,
        flex: 1,
      },
      {
        field: 'numOfLines',
        headerName: 'inventJournalMovement.fields.lines',
        width: 90,
        type: 'number',
        align: 'right',
      },
      { field: 'postedLabel', headerName: 'inventJournalMovement.fields.posted', width: 95 },
    ],
    []
  );

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['inventory-journals'] });
  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      notifySuccess(done);
    } catch (error) {
      notifyError(error instanceof Error ? error.message : String(error));
    } finally {
      await refresh();
    }
  };

  const config: EnterpriseListConfig<MovementJournalRow> = {
    showSearchCommand: true,
    recordTableName: 'InventJournalTable',
    getAuditRecordId: (row) => row.recId,
    contextLabel: t('inventJournalMovement.title', 'Movement'),
    searchFields: [
      { field: 'journalId', label: label('journal', 'Journal') },
      { field: 'journalNameId', label: label('name', 'Name') },
      { field: 'description', label: label('description', 'Description') },
    ],
    crud: {
      editPermission: PERMISSIONS.INVENTORY_TRANSACTION_EDIT,
      newPermission: PERMISSIONS.INVENTORY_TRANSACTION_CREATE,
      deletePermission: PERMISSIONS.INVENTORY_TRANSACTION_DELETE,
      onEdit: (row) => navigate(INVENTORY_ROUTE_PATHS.movementJournal(row.journalId)),
      onNew: () => setCreating(true),
      // A posted journal is history: D365 does not delete it.
      canDelete: (selected) => selected.length > 0 && selected.every((x) => !x.posted),
      onDelete: (selected) =>
        void run(
          () => Promise.all(selected.map((x) => inventJournalApi.delete(x.journalId))),
          t('inventJournalMovement.messages.deleted', 'Journal deleted.')
        ),
    },
    getCommands: (row) => [
      {
        id: 'validate',
        label: t('inventJournalMovement.commands.validate', 'Validate'),
        disabled: true,
      },
      {
        id: 'post',
        label: t('inventJournalMovement.commands.post', 'Post'),
        permission: PERMISSIONS.INVENTORY_TRANSACTION_EDIT,
        requiresSelection: true,
        disabled: !row || row.posted || row.numOfLines === 0,
        onClick: () =>
          row &&
          void run(
            () => inventJournalApi.post(row.journalId),
            t('inventJournalMovement.messages.posted', 'Journal {{journal}} posted.', {
              journal: row.journalId,
            })
          ),
      },
      {
        id: 'functions',
        label: t('inventJournalMovement.commands.functions', 'Functions'),
        disabled: true,
      },
      {
        id: 'viewPostings',
        label: t('inventJournalMovement.commands.viewPostings', 'View postings'),
        disabled: true,
      },
      { id: 'print', label: t('inventJournalMovement.commands.print', 'Print'), disabled: true },
      { id: 'unlock', label: t('inventJournalMovement.commands.unlock', 'Unlock'), disabled: true },
      {
        id: 'workflow',
        label: t('inventJournalMovement.commands.workflow', 'Workflow'),
        disabled: true,
      },
    ],
    advancedFilter: {
      fieldLabel: label('journal', 'Journal'),
      fields: [
        { field: 'journalId', label: label('journal', 'Journal') },
        { field: 'journalNameId', label: label('name', 'Name') },
        { field: 'description', label: label('description', 'Description') },
        { field: 'postedLabel', label: label('posted', 'Posted') },
      ],
      getValue: (row) => row.journalId,
    },
    relatedInformation: {
      sections: (row) => [
        {
          id: 'journal',
          label: label('journal', 'Journal'),
          defaultExpanded: true,
          content: (
            <ListInfoValue
              value={row ? `${row.journalId}\n${row.description}` : ''}
              empty={t('inventJournalMovement.selectJournal', 'Select a journal.')}
            />
          ),
        },
        {
          id: 'warehouse',
          label: label('warehouse', 'Site / warehouse'),
          content: (
            <ListInfoValue
              value={
                row ? [row.inventSiteId, row.inventLocationId].filter(Boolean).join(' / ') : ''
              }
              empty={t('inventJournalMovement.selectJournal', 'Select a journal.')}
            />
          ),
        },
        {
          id: 'status',
          label: label('posted', 'Posted'),
          content: (
            <ListInfoValue
              value={
                row ? `${yesNo(row.posted)} · ${row.numOfLines} ${label('lines', 'Lines')}` : ''
              }
              empty={t('inventJournalMovement.selectJournal', 'Select a journal.')}
            />
          ),
        },
      ],
    },
  };

  return (
    <SimpleListPage
      title={t('inventJournalMovement.title', 'Movement')}
      enterpriseConfig={config}
      dataSource={{ type: 'controlled', rows }}
      columns={columns}
      loading={journals.isLoading}
      error={journals.error instanceof Error ? journals.error.message : null}
      onRetry={() => journals.refetch()}
      dataGridProps={{
        storageKey: 'inventory.journals.movement',
        selectionMode: 'multiple',
      }}
      dialogs={
        <MovementJournalCreateDialog
          open={creating}
          onClose={() => setCreating(false)}
          onCreated={(journal) => {
            setCreating(false);
            void refresh();
            navigate(INVENTORY_ROUTE_PATHS.movementJournal(journal.journalId));
          }}
        />
      }
    />
  );
}
