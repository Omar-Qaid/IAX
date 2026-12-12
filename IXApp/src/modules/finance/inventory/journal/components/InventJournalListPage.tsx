import React, { useMemo, useRef, useState } from 'react';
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
import { canPostJournal } from './inventJournalDraft';
import { InventJournalCreateForKind } from './InventJournalCreateForKind';
import { COUNTING_JOURNAL_KIND } from './inventJournalKinds';
import { CountingCreateLinesDialog } from './CountingCreateLinesDialog';
import type { InventJournalKind } from './inventJournalKinds';
import { errorMessage, errorMessageOrNull } from '@core/errors/errorMessage';

interface InventJournalRow {
  id: string;
  recId: number;
  journalId: string;
  journalNameId: string;
  description: string;
  numOfLines: number;
  posted: boolean;
  postedLabel: string;
  /** Counting: Post needs a confirmed count. */
  canPost: boolean;
  inventSiteId: string;
  inventLocationId: string;
}

/**
 * D365 Inventory management > Journal entries > Items > Movement / Counting: the InventJournalTable
 * list of one journal type.
 */
export function InventJournalListPage({ kind }: { kind: InventJournalKind }): React.ReactElement {
  const { t } = useAppTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pending = useRef(false);
  const [working, setWorking] = useState(false);
  const company = useCompanyStore((state) => state.currentCompany);
  const { notifySuccess, notifyError } = useNotifications();
  const [creating, setCreating] = useState(false);
  const [creatingLines, setCreatingLines] = useState<InventJournalRow | null>(null);
  const isCounting = kind.journalType === COUNTING_JOURNAL_KIND.journalType;
  const lookups = useQuery({
    queryKey: ['inventory', 'movement-journal', company, 'lookups'],
    queryFn: ({ signal }) => inventJournalApi.lookups(signal),
    enabled: isCounting,
  });
  const queryKey = ['inventory-journals', kind.journalType, company];
  const journals = useQuery({
    queryKey,
    queryFn: ({ signal }) => inventJournalApi.list(signal),
  });

  const yesNo = (value: boolean) => (value ? t('common.yes', 'Yes') : t('common.no', 'No'));
  const rows = useMemo<InventJournalRow[]>(
    () =>
      (journals.data ?? [])
        .filter((x: InventJournal) => x.journalType === kind.journalType)
        .map((x) => ({
          id: x.journalId,
          recId: x.recId,
          journalId: x.journalId,
          journalNameId: x.journalNameId,
          description: x.description,
          numOfLines: x.numOfLines,
          posted: x.posted,
          postedLabel: x.posted ? t('common.yes', 'Yes') : '',
          canPost: canPostJournal(x),
          inventSiteId: x.inventSiteId,
          inventLocationId: x.inventLocationId,
        })),
    [journals.data, kind.journalType, t]
  );

  const label = (key: string, fallback: string) =>
    t(`inventJournalMovement.fields.${key}`, fallback);
  const columns = useMemo<ColumnDef<InventJournalRow>[]>(
    () => [
      {
        field: 'journalId',
        headerName: 'inventJournalMovement.fields.journal',
        width: 150,
        pinned: 'left',
        getDetailHref: (row) => kind.detailPath(row.journalId),
      },
      {
        preview: { entity: 'inventJournalName' },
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
      // D365 shows Posted as a check mark.
      {
        field: 'posted',
        headerName: 'inventJournalMovement.fields.posted',
        width: 75,
        type: 'boolean',
      },
    ],
    [kind]
  );

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['inventory-journals'] });
  const run = async (action: () => Promise<unknown>, done: string) => {
    if (pending.current) return;
    pending.current = true;
    setWorking(true);
    try {
      await action();
      notifySuccess(done);
    } catch (error) {
      notifyError(errorMessage(error));
    } finally {
      try {
        await refresh();
      } finally {
        pending.current = false;
        setWorking(false);
      }
    }
  };

  const title = t(`${kind.listKey}.title`, kind.title);
  const config: EnterpriseListConfig<InventJournalRow> = {
    titleIsView: true,
    showSearchCommand: true,
    recordTableName: 'InventJournalTable',
    getAuditRecordId: (row) => row.recId,
    contextLabel: title,
    searchFields: [
      { field: 'journalId', label: label('journal', 'Journal') },
      { field: 'journalNameId', label: label('name', 'Name') },
      { field: 'description', label: label('description', 'Description') },
    ],
    crud: {
      editPermission: PERMISSIONS.INVENTORY_TRANSACTION_EDIT,
      newPermission: PERMISSIONS.INVENTORY_TRANSACTION_CREATE,
      deletePermission: PERMISSIONS.INVENTORY_TRANSACTION_DELETE,
      onEdit: (row) => navigate(kind.detailPath(row.journalId)),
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
        disabled: working || !row || !row.canPost || row.numOfLines === 0,
        onClick: () =>
          row &&
          void run(
            () => inventJournalApi.post(row.journalId),
            t('inventJournalMovement.messages.posted', 'Journal {{journal}} posted.', {
              journal: row.journalId,
            })
          ),
      },
      // D365 Counting > Create lines > On-hand (counting journals only).
      ...(isCounting
        ? [
            {
              id: 'createLines',
              label: t('inventJournalCount.commands.createLinesMenu', 'Create lines'),
              groups: [
                {
                  id: 'createLines',
                  label: t('inventJournalCount.commands.createLinesMenu', 'Create lines'),
                  actions: [
                    {
                      id: 'createLinesOnHand',
                      label: t('inventJournalCount.commands.onHand', 'On-hand'),
                      disabled: !row || row.posted,
                      onClick: () => row && setCreatingLines(row),
                    },
                  ],
                },
              ],
            },
          ]
        : []),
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
      title={title}
      enterpriseConfig={config}
      dataSource={{ type: 'controlled', rows }}
      columns={columns}
      loading={journals.isLoading}
      error={errorMessageOrNull(journals.error)}
      onRetry={() => journals.refetch()}
      dataGridProps={{
        storageKey: kind.storageKey,
        selectionMode: 'multiple',
      }}
      dialogs={
        <>
          {creatingLines && (
            <CountingCreateLinesDialog
              open
              journalId={creatingLines.journalId}
              siteId={creatingLines.inventSiteId}
              warehouseId={creatingLines.inventLocationId}
              lookups={lookups.data}
              onClose={() => setCreatingLines(null)}
              onCreated={(message) => {
                setCreatingLines(null);
                notifySuccess(message);
                void refresh();
              }}
            />
          )}
          <InventJournalCreateForKind
            kind={kind}
            open={creating}
            onClose={() => setCreating(false)}
            onCreated={(journal) => {
              setCreating(false);
              void refresh();
              navigate(kind.detailPath(journal.journalId));
            }}
          />
        </>
      }
    />
  );
}
