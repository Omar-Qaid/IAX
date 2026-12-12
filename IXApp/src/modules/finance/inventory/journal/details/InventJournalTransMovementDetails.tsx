import React, { useMemo, useState } from 'react';
import { Alert, Box, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import { useQuery } from '@tanstack/react-query';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import {
  MasterDetailField,
  MasterDetailLineDetails,
  MasterDetailLines,
  MasterDetailLinesGrid,
  MasterDetailPage,
} from '@patterns/master-detail';
import type { DetailSectionConfig } from '@patterns/list-details/types';
import { CommitAwareCrudActions } from '@shared/components/action-pane/CommitAwareCrudActions';
import { ActionPaneBackButton } from '@shared/components/action-pane/ActionPaneBackButton';
import { useNotifications } from '@shared/hooks/useNotifications';
import { inventJournalApi } from '../api/inventJournalApi';
import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';
import {
  useInventJournalTransMovementDocument,
  type InventJournalTransMovementDocumentOptions,
} from './useInventJournalTransMovementDocument';
import {
  buildInventJournalTransMovementHeaderSections,
  buildMovementHeaderSummary,
  movementHeaderValues,
} from './InventJournalTransMovementHeaderSections';
import {
  buildInventJournalTransCountLineColumns,
  buildInventJournalTransMovementLineColumns,
} from '../lines/InventJournalTransMovementLineColumns';
import { COUNTING_JOURNAL_KIND, type InventJournalKind } from '../components/inventJournalKinds';
import { CountingCreateLinesDialog } from '../components/CountingCreateLinesDialog';
import { recordTableId } from '@shared/components/documents/recordTableIds';
import {
  useSiteWarehouseOptions,
  warehouseInSite,
} from '@modules/Shared/components/site-warehouse-lookup';
import {
  newMovementLine,
  type InventJournalTransMovementLine,
} from './inventJournalTransMovementModel';
import { errorMessage } from '@core/errors/errorMessage';
import { PRODUCT_INFORMATION_ROUTE_PATHS } from '@modules/finance/product-information/routes/productInformationRoutePaths';

export interface InventJournalTransMovementDetailsProps extends InventJournalTransMovementDocumentOptions {
  kind: InventJournalKind;
  listPath: string;
  onSelect: (id: string) => void;
  onBack: () => void;
  onNew: () => void;
}

/**
 * D365 inventory journal lines (movement or counting): journal list, header details, lines and
 * line details. A counting journal adds the count cycle: create lines from on-hand, freeze the
 * on-hand, confirm the counted quantities, then post the differences.
 */
export function InventJournalTransMovementDetails(
  props: InventJournalTransMovementDetailsProps
): React.ReactElement {
  const { t } = useAppTranslation();
  const { notifySuccess, notifyError } = useNotifications();
  const {
    document,
    records,
    loading,
    loadError,
    error: saveError,
    busy: saving,
    editing,
    grid,
    tab,
    switchTab,
    filterVisible,
    onSearch,
    beginEdit,
    update,
    save,
    cancel,
    refresh,
  } = useInventJournalTransMovementDocument(props);
  const label = (key: string, fallback: string) =>
    t(`inventJournalTransMovement.fields.${key}`, fallback);
  const [selectedLineId, setSelectedLineId] = useState<string>();
  const [lineTab, setLineTab] = useState('general');
  const [offsetLabels, setOffsetLabels] = useState<Record<number, string>>({});
  const [working, setWorking] = useState(false);
  const [creatingLines, setCreatingLines] = useState(false);
  const busy = saving || working;
  const counting = props.kind.journalType === COUNTING_JOURNAL_KIND.journalType;
  const { offsetAccount, transfer } = props.kind;
  const listTitle = t(`${props.kind.listKey}.title`, props.kind.title);
  const siteWarehouseOptions = useSiteWarehouseOptions();
  const siteWarehouse = (
    line: InventJournalTransMovementLine,
    row: Partial<InventJournalTransMovementLine>
  ): Partial<InventJournalTransMovementLine> => {
    const warehouse = String(row.inventLocationId ?? line.inventLocationId ?? '');
    if (warehouse && warehouse !== line.inventLocationId) {
      const site = siteWarehouseOptions.data?.warehouses.find((x) => x.id === warehouse)?.siteId;
      return site ? { inventSiteId: site } : {};
    }
    const site = String(row.inventSiteId ?? line.inventSiteId ?? '');
    return site !== line.inventSiteId &&
      !warehouseInSite(siteWarehouseOptions.data, warehouse, site)
      ? { inventLocationId: '' }
      : {};
  };
  const lookups = useQuery({
    queryKey: ['inventory', 'movement-journal', props.company, 'lookups'],
    queryFn: ({ signal }) => inventJournalApi.lookups(signal),
  });

  const posted = document?.posted ?? false;
  const frozen = document?.countingFrozen ?? false;
  const confirmed = document?.countingConfirmed ?? false;
  const canChange = props.canEdit && !posted && !frozen;
  const lines = document?.lines ?? [];
  const selectedLine = lines.find((line) => line.id === selectedLineId);
  const offsetText = (ledgerDimension: number) =>
    !ledgerDimension ? '' : (offsetLabels[ledgerDimension] ?? String(ledgerDimension));
  const productName = (itemId: string) =>
    lookups.data?.items.find((x) => x.code === itemId)?.description ?? '';
  const amount = (value: number) =>
    Number(value ?? 0).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const columns = useMemo(
    () =>
      counting
        ? buildInventJournalTransCountLineColumns({ lookups: lookups.data, t })
        : buildInventJournalTransMovementLineColumns({
            t,
            lookups: lookups.data,
            offsetText: (id) => (!id ? '' : (offsetLabels[id] ?? String(id))),
            onOffsetLabel: (id, text) => setOffsetLabels((current) => ({ ...current, [id]: text })),
            offsetAccount,
            transfer,
          }),
    [counting, lookups.data, offsetAccount, offsetLabels, t, transfer]
  );

  const run = async (action: () => Promise<unknown>, done: string) => {
    setWorking(true);
    try {
      await action();
      notifySuccess(done);
    } catch (error) {
      notifyError(errorMessage(error));
    } finally {
      setWorking(false);
      refresh();
    }
  };

  const addLine = async () => {
    // View mode: New line switches the journal to edit mode first (D365).
    if (!editing) beginEdit();
    if (grid.current && !(await grid.current.saveEdit())) return;
    let created: InventJournalTransMovementLine | undefined;
    update((current) => {
      created = newMovementLine(current);
      return { ...current, lines: [...current.lines, created] };
    });
    if (created) setSelectedLineId(created.id);
  };
  const removeLine = () => {
    grid.current?.cancelEdit();
    update((current) => ({
      ...current,
      lines: current.lines.filter((line) => line.id !== selectedLineId),
    }));
    setSelectedLineId(undefined);
  };

  const fastTab = (id: string, title: string, content: React.ReactNode): DetailSectionConfig => ({
    id,
    title,
    visualVariant: 'legalEntity',
    content: <Box sx={{ gridColumn: '1 / -1', minWidth: 0 }}>{content}</Box>,
  });

  const linesSection = fastTab(
    'journal-lines',
    t('inventJournalTransMovement.groups.journalLines', 'Journal lines'),
    <MasterDetailLines
      toolbarLabel={t('inventJournalTransMovement.groups.journalLines', 'Journal lines')}
      saving={busy}
      actions={[
        {
          id: 'add',
          label: t('actions.new', 'New'),
          icon: <AddIcon />,
          disabled: !canChange || busy,
          onClick: () => void addLine(),
        },
        {
          id: 'remove',
          label: t('actions.delete', 'Delete'),
          icon: <DeleteOutlineIcon />,
          disabled: !editing || busy || !selectedLine,
          onClick: removeLine,
        },
      ]}
      grid={
        <MasterDetailLinesGrid<InventJournalTransMovementLine>
          ref={grid}
          rows={lines}
          columns={columns}
          storageKey={`${props.kind.storageKey}.lines`}
          editing={editing}
          busy={busy}
          canEdit={canChange}
          onEdit={beginEdit}
          hideFilterRow={!filterVisible}
          selectionMode="single"
          selectedIds={selectedLineId ? [selectedLineId] : []}
          onRowClick={(line) => setSelectedLineId(line.id)}
          onSelectionChange={(ids) => setSelectedLineId(ids[0] ? String(ids[0]) : undefined)}
          onRowSave={(row) =>
            update((current) => ({
              ...current,
              lines: current.lines.map((line) =>
                line.id === row.id
                  ? {
                      ...line,
                      ...row,
                      // Picking another item defaults its inventory unit, as D365 does.
                      unit:
                        row.itemId &&
                        row.itemId !== line.itemId &&
                        (row.unit ?? line.unit) === line.unit
                          ? (lookups.data?.items.find((x) => x.code === row.itemId)?.unit ??
                            line.unit)
                          : String(row.unit ?? line.unit),
                      qty: Number(row.qty ?? line.qty),
                      counted: Number(row.counted ?? line.counted),
                      costPrice: Number(row.costPrice ?? line.costPrice),
                      ledgerDimension: Number(row.ledgerDimension ?? line.ledgerDimension),
                      transDate: String(row.transDate ?? line.transDate).slice(0, 10),
                      // As on sales order lines: a warehouse sets its site; a site change clears
                      // a warehouse of another site.
                      ...siteWarehouse(line, row),
                    }
                  : line
              ),
            }))
          }
        />
      }
    />
  );

  const lineFields = (line: InventJournalTransMovementLine) =>
    lineTab === 'general' ? (
      <>
        <MasterDetailField label={label('journal', 'Journal')} value={document?.journalId} />
        <MasterDetailField
          label={label('lineNumber', 'Line number')}
          value={line.lineNum}
          numeric
        />
        <MasterDetailField label={label('date', 'Date')} value={line.transDate?.slice(0, 10)} />
        <MasterDetailField
          label={label('itemNumber', 'Item number')}
          value={line.itemId}
          masterRoute={
            line.itemId
              ? PRODUCT_INFORMATION_ROUTE_PATHS.releasedProductDetails(line.itemId)
              : undefined
          }
        />
        <MasterDetailField
          label={label('productName', 'Product name')}
          value={productName(line.itemId)}
        />
        {counting && (
          <>
            <MasterDetailField
              label={t('inventJournalCount.fields.onHand', 'On-hand')}
              value={line.inventOnHand}
              numeric
            />
            <MasterDetailField
              label={t('inventJournalCount.fields.counted', 'Counted')}
              value={line.counted}
              numeric
            />
          </>
        )}
        <MasterDetailField label={label('quantity', 'Quantity')} value={line.qty} numeric />
        <MasterDetailField label={label('unit', 'Unit')} value={line.unit} />
        {!counting && (
          <>
            <MasterDetailField
              label={label('costPrice', 'Cost price')}
              value={amount(line.costPrice)}
              numeric
            />
            <MasterDetailField
              label={label('costAmount', 'Cost amount')}
              value={editing ? '—' : amount(line.costAmount)}
              numeric
            />
            {offsetAccount && (
              <MasterDetailField
                label={label('offsetAccount', 'Offset account')}
                value={offsetText(line.ledgerDimension)}
                lookup
              />
            )}
          </>
        )}
      </>
    ) : lineTab === 'inventoryDimensions' ? (
      <>
        <MasterDetailField label={label('site', 'Site')} value={line.inventSiteId} />
        <MasterDetailField label={label('warehouse', 'Warehouse')} value={line.inventLocationId} />
        {transfer && (
          <>
            <MasterDetailField
              label={t('inventJournalTransfer.fields.toSite', 'To site')}
              value={line.toInventSiteId}
            />
            <MasterDetailField
              label={t('inventJournalTransfer.fields.toWarehouse', 'To warehouse')}
              value={line.toInventLocationId}
            />
          </>
        )}
        <MasterDetailField label={label('location', 'Location')} value={line.wmsLocationId} />
        <MasterDetailField
          label={label('batchNumber', 'Batch number')}
          value={line.inventBatchId}
        />
        <MasterDetailField
          label={label('serialNumber', 'Serial number')}
          value={line.inventSerialId}
        />
      </>
    ) : (
      <MasterDetailField
        label={label('offsetAccount', 'Offset account')}
        value={offsetText(line.ledgerDimension)}
        lookup
      />
    );

  const lineDetails = fastTab(
    'line-details',
    t('inventJournalTransMovement.groups.lineDetails', 'Line details'),
    <MasterDetailLineDetails
      ariaLabel={t('inventJournalTransMovement.groups.lineDetails', 'Line details')}
      tabs={[
        { value: 'general', label: t('common.general', 'General') },
        // Adjustment, transfer and counting lines post to the inventory posting setup accounts.
        ...(!offsetAccount
          ? []
          : [
              {
                value: 'financialDimension',
                label: t(
                  'inventJournalTransMovement.groups.financialDimension',
                  'Financial dimension'
                ),
              },
            ]),
        {
          value: 'inventoryDimensions',
          label: t('inventJournalTransMovement.groups.inventoryDimensions', 'Inventory dimensions'),
        },
      ]}
      value={lineTab}
      onChange={setLineTab}
      hasLine={Boolean(selectedLine)}
      emptyLabel={t('inventJournalTransMovement.selectLine', 'Select a journal line.')}
    >
      {selectedLine && lineFields(selectedLine)}
    </MasterDetailLineDetails>
  );

  const sections: DetailSectionConfig[] = [
    ...(saveError ? [fastTab('save-error', '', <Alert severity="error">{saveError}</Alert>)] : []),
    ...(posted
      ? [
          fastTab(
            'posted',
            '',
            <Typography variant="body2" color="text.secondary">
              {t(
                'inventJournalTransMovement.postedReadOnly',
                'This journal is posted and can no longer be changed.'
              )}
            </Typography>
          ),
        ]
      : []),
    ...(tab === 'header'
      ? buildInventJournalTransMovementHeaderSections(t)
      : [buildMovementHeaderSummary(t), linesSection, lineDetails]),
  ];

  return (
    <>
      <MasterDetailPage
        breadcrumb={{ listPath: props.listPath, labelKey: `${props.kind.listKey}.title` }}
        records={records}
        selectedId={props.documentId}
        onSelect={(id) => {
          if (!editing && !busy) props.onSelect(id);
        }}
        title={document?.title ?? t('common.loading', 'Loading')}
        subtitle={listTitle}
        viewLabel={t('common.standardView', 'Standard view')}
        status={
          document
            ? posted
              ? t('inventJournalTransMovement.posted', 'Posted')
              : confirmed
                ? t('inventJournalCount.status.confirmed', 'Count confirmed')
                : frozen
                  ? t('inventJournalCount.status.frozen', 'Counting in progress')
                  : t('inventJournalTransMovement.notPosted', 'Not posted')
            : undefined
        }
        loading={loading}
        error={loadError?.message}
        onRetry={refresh}
        onRefresh={refresh}
        filterLabel={t('actions.filter', 'Filter')}
        emptyLabel={t('messages.noRecords', 'No records')}
        editing={editing || busy}
        navigationWidthStorageKey={props.kind.storageKey}
        backAction={
          <ActionPaneBackButton
            label={t('actions.back', 'Back')}
            onClick={props.onBack}
            disabled={editing || busy}
          />
        }
        actionPane={
          <CommitAwareCrudActions
            editLabel={t('actions.edit', 'Edit')}
            newLabel={t('actions.new', 'New')}
            deleteLabel={t('actions.delete', 'Delete')}
            saveLabel={t('actions.save', 'Save')}
            cancelLabel={t('actions.cancel', 'Cancel')}
            editPermission={PERMISSIONS.INVENTORY_TRANSACTION_EDIT}
            newPermission={PERMISSIONS.INVENTORY_TRANSACTION_CREATE}
            deletePermission={PERMISSIONS.INVENTORY_TRANSACTION_DELETE}
            savePermission={PERMISSIONS.INVENTORY_TRANSACTION_EDIT}
            canEdit={canChange && Boolean(document) && !busy}
            canNew={!busy}
            canDelete={Boolean(document) && !posted && !frozen && !busy}
            editing={editing}
            saving={busy}
            onEdit={beginEdit}
            onNew={props.onNew}
            onDelete={() =>
              document &&
              void run(
                async () => {
                  await inventJournalApi.delete(document.journalId);
                  props.onBack();
                },
                t('inventJournalMovement.messages.deleted', 'Journal deleted.')
              )
            }
            onSave={() => save()}
            onCancel={() => {
              cancel();
              setSelectedLineId(undefined);
            }}
          />
        }
        commands={[
          {
            id: 'validate',
            label: t('inventJournalMovement.commands.validate', 'Validate'),
            disabled: true,
          },
          {
            id: 'post',
            label: t('inventJournalMovement.commands.post', 'Post'),
            // A counting journal posts its confirmed differences only.
            disabled:
              !document ||
              posted ||
              (counting && !confirmed) ||
              editing ||
              busy ||
              lines.length === 0,
            onClick: () =>
              document &&
              void run(
                () => inventJournalApi.post(document.journalId),
                t('inventJournalMovement.messages.posted', 'Journal {{journal}} posted.', {
                  journal: document.journalId,
                })
              ),
          },
          ...(counting
            ? [
                {
                  id: 'createLines',
                  label: t('inventJournalCount.commands.createLines', 'Create lines: on-hand'),
                  disabled: !document || !canChange || editing || busy,
                  onClick: () => setCreatingLines(true),
                },
                {
                  id: 'freeze',
                  label: t('inventJournalCount.commands.freeze', 'Start count'),
                  disabled: !document || posted || frozen || editing || busy || lines.length === 0,
                  onClick: () =>
                    document &&
                    void run(
                      () => inventJournalApi.freezeCount(document.journalId),
                      t(
                        'inventJournalCount.messages.frozen',
                        'On-hand is frozen on the lines. Enter the count and confirm it.'
                      )
                    ),
                },
                {
                  id: 'confirm',
                  label: t('inventJournalCount.commands.confirm', 'Confirm count'),
                  disabled: !document || posted || !frozen || confirmed || editing || busy,
                  onClick: () =>
                    document &&
                    void run(
                      () =>
                        inventJournalApi.confirmCount(
                          document.journalId,
                          Object.fromEntries(
                            lines.map((line) => [line.recId, Number(line.counted)])
                          )
                        ),
                      t('inventJournalCount.messages.confirmed', 'Count confirmed.')
                    ),
                },
                {
                  id: 'cancelCount',
                  label: t('inventJournalCount.commands.cancel', 'Cancel count'),
                  disabled: !document || posted || !frozen || editing || busy,
                  onClick: () =>
                    document &&
                    void run(
                      () => inventJournalApi.cancelCount(document.journalId),
                      t('inventJournalCount.messages.cancelled', 'Count cancelled.')
                    ),
                },
              ]
            : [
                {
                  id: 'functions',
                  label: t('inventJournalMovement.commands.functions', 'Functions'),
                  disabled: true,
                },
              ]),
          {
            id: 'viewPostings',
            label: t('inventJournalMovement.commands.viewPostings', 'View postings'),
            disabled: true,
          },
          {
            id: 'print',
            label: t('inventJournalMovement.commands.print', 'Print'),
            disabled: true,
          },
        ]}
        viewTabs={{ value: tab, onChange: (value) => void switchTab(value) }}
        onSearch={() => void onSearch()}
        values={movementHeaderValues(document)}
        canEditField={() => false}
        sections={sections}
        recordTableName="InventJournalTable"
        getAuditRecordId={() => document?.recId ?? 0}
        attachments={
          document?.recId && !editing
            ? { refTableId: recordTableId('InventJournalTable'), refRecId: document.recId }
            : undefined
        }
        advancedFilter={{
          title: t('filters.title', 'Filter'),
          fields: [
            {
              id: 'journalId',
              label: t('inventJournalMovement.fields.journal', 'Journal'),
              getValue: (record) => record.journalId,
            },
            {
              id: 'journalNameId',
              label: t('inventJournalMovement.fields.name', 'Name'),
              getValue: (record) => record.journalNameId,
            },
            {
              id: 'description',
              label: t('inventJournalMovement.fields.description', 'Description'),
              getValue: (record) => record.description,
            },
            {
              id: 'posted',
              label: t('inventJournalMovement.fields.posted', 'Posted'),
              getValue: (record) => (record.posted ? t('common.yes', 'Yes') : t('common.no', 'No')),
            },
          ],
        }}
        relatedInformation={{
          title: t('relatedInformation.title', 'Related information'),
          sections: [
            {
              id: 'journal',
              label: label('journal', 'Journal'),
              defaultExpanded: true,
              content: (
                <Typography sx={{ fontSize: '0.75rem', whiteSpace: 'pre-line' }}>
                  {document ? `${document.journalId}\n${document.description}` : ''}
                </Typography>
              ),
            },
          ],
        }}
      />
      {counting && document && (
        <CountingCreateLinesDialog
          open={creatingLines}
          journalId={document.journalId}
          siteId={document.inventSiteId}
          warehouseId={document.inventLocationId}
          lookups={lookups.data}
          onClose={() => setCreatingLines(false)}
          onCreated={(message) => {
            setCreatingLines(false);
            notifySuccess(message);
            refresh();
          }}
        />
      )}
    </>
  );
}
