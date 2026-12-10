import { useInventTransferOrderDocument } from './useInventTransferOrderDocument';
import {
  buildInventTransferOrderHeaderSections,
  HEADER_FIELDS,
} from './InventTransferOrderHeaderSections';
import { buildInventTransferOrderLineColumns } from '../lines/InventTransferOrderLineColumns';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box } from '@mui/material';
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
import type { DetailSectionConfig, DetailValue } from '@patterns/list-details/types';
import { CommitAwareCrudActions } from '@shared/components/action-pane/CommitAwareCrudActions';
import { ActionPaneBackButton } from '@shared/components/action-pane/ActionPaneBackButton';
import { useNotifications } from '@shared/hooks/useNotifications';
import { ConfirmationDialog } from '@shared/components/dialogs/ConfirmationDialog';
import { recordTableId } from '@shared/components/documents/recordTableIds';
import { inventJournalApi } from '../../journal/api/inventJournalApi';
import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';
import {
  inventTransferOrderApi,
  newTransferLine,
  TRANSFER_STATUS,
  type InventTransferOrderLine,
} from '../api/inventTransferOrderApi';
import { useSiteWarehouseOptions } from '@modules/Shared/components/site-warehouse-lookup';
import { useTransferStatusLabel } from '../components/useTransferStatusLabel';

export interface InventTransferOrderDetailsProps {
  company: string;
  documentId: string;
  canEdit: boolean;
  onSelect: (id: string) => void;
  onBack: () => void;
  onNew: () => void;
  /** A new order was saved and has its number now. */
  onCreated: (id: string) => void;
}

/**
 * D365 transfer order: Lines view (header summary, transfer order lines, line details) and
 * Header view. A new order is composed here and created on Save with its lines; a created order
 * is shipped from the source into transit, then received from transit into the destination.
 */
export function InventTransferOrderDetails(
  props: InventTransferOrderDetailsProps
): React.ReactElement {
  const { t } = useAppTranslation();
  const { notifySuccess, notifyError } = useNotifications();
  const statusLabel = useTransferStatusLabel();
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
  } = useInventTransferOrderDocument({
    company: props.company,
    documentId: props.documentId,
    canEdit: props.canEdit,
  });
  const label = (key: string, fallback: string) => t(`inventTransferOrder.fields.${key}`, fallback);
  const heading = (key: string, fallback: string) =>
    t(`inventTransferOrder.groups.${key}`, fallback);
  const [selectedLineId, setSelectedLineId] = useState<string>();
  const [lineTab, setLineTab] = useState('general');
  const [working, setWorking] = useState(false);
  const actionPending = useRef(false);
  const busy = saving || working;
  const siteWarehouses = useSiteWarehouseOptions();
  const lookups = useQuery({
    queryKey: ['inventory', 'journal', props.company, 'lookups'],
    queryFn: ({ signal }) => inventJournalApi.lookups(signal),
  });

  const remainLabel = (value: number) => (value ? statusLabel(value) : '');
  const isNew = document?.isNew ?? false;
  const status = document?.transferStatus ?? TRANSFER_STATUS.Created;
  // D365: a transfer order can be changed or deleted while it is Created and nothing has shipped.
  const editable =
    isNew ||
    (status === TRANSFER_STATUS.Created && (document?.lines ?? []).every((x) => !x.qtyShipped));
  const [deleting, setDeleting] = useState(false);
  const lines = document?.lines ?? [];
  const selectedLine = lines.find((line) => line.id === selectedLineId);

  // A new order opens in edit mode, and moves to its number once it is created.
  useEffect(() => {
    if (isNew && !editing && !busy) beginEdit();
  }, [beginEdit, busy, editing, isNew]);
  const { documentId, onCreated } = props;
  useEffect(() => {
    if (document && !document.isNew && document.id !== documentId) onCreated(document.id);
  }, [document, documentId, onCreated]);

  const run = async (action: () => Promise<unknown>, done: string) => {
    if (actionPending.current || saving || !props.canEdit) return;
    actionPending.current = true;
    setWorking(true);
    try {
      await action();
      await refresh();
      notifySuccess(done);
    } catch (error) {
      notifyError(error instanceof Error ? error.message : String(error));
    } finally {
      setWorking(false);
      actionPending.current = false;
    }
  };
  const ship = (action: 'ship' | 'receive') =>
    document &&
    void run(
      async () =>
        inventTransferOrderApi.post(await inventTransferOrderApi.get(document.transferId), action),
      action === 'ship'
        ? t('inventTransferOrder.messages.shipped', 'Transfer order {{id}} shipped.', {
            id: document.transferId,
          })
        : t('inventTransferOrder.messages.received', 'Transfer order {{id}} received.', {
            id: document.transferId,
          })
    );

  const columns = useMemo(
    () => buildInventTransferOrderLineColumns(document, lookups.data),
    [document, lookups.data]
  );

  const addLine = async () => {
    if (grid.current && !(await grid.current.saveEdit())) return;
    let created: InventTransferOrderLine | undefined;
    update((current) => {
      created = newTransferLine(current);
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

  const unavailable = (id: string, fallback: string) => ({
    id,
    label: t(`inventTransferOrder.ribbon.${id}`, fallback),
    disabled: true,
    tooltip: t('common.notAvailableYet', 'Not available yet'),
  });
  const removeOrder = async () => {
    if (!document || actionPending.current) return;
    actionPending.current = true;
    setWorking(true);
    try {
      await inventTransferOrderApi.delete(document.transferId);
      notifySuccess(
        t('inventTransferOrder.messages.deleted', {
          defaultValue: 'Transfer order {{transfer}} deleted.',
          transfer: document.transferId,
        })
      );
      setDeleting(false);
      props.onBack();
    } catch (error) {
      notifyError(error instanceof Error ? error.message : String(error));
    } finally {
      actionPending.current = false;
      setWorking(false);
    }
  };

  const { values, headerSummary, headerSections } = buildInventTransferOrderHeaderSections(
    document,
    lookups.data,
    status,
    statusLabel,
    label,
    heading,
    siteWarehouses.data?.warehouses
  );

  const fastTab = (id: string, title: string, content: React.ReactNode): DetailSectionConfig => ({
    id,
    title,
    visualVariant: 'legalEntity',
    content: <Box sx={{ gridColumn: '1 / -1', minWidth: 0 }}>{content}</Box>,
  });
  const linesSection = fastTab(
    'transfer-order-lines',
    heading('transferOrderLines', 'Transfer order lines'),
    <MasterDetailLines
      toolbarLabel={heading('transferOrderLines', 'Transfer order lines')}
      saving={busy}
      actions={[
        {
          id: 'add',
          label: t('actions.add', 'Add'),
          icon: <AddIcon />,
          disabled: !editable || !editing || busy,
          onClick: () => void addLine(),
        },
        {
          id: 'remove',
          label: t('actions.remove', 'Remove'),
          icon: <DeleteOutlineIcon />,
          disabled: !editable || !editing || busy || !selectedLine,
          onClick: removeLine,
        },
      ]}
      grid={
        <MasterDetailLinesGrid<InventTransferOrderLine>
          ref={grid}
          rows={lines}
          columns={columns}
          storageKey="inventory.transfer-order.lines"
          editing={editing}
          busy={busy}
          canEdit={props.canEdit && editable}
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
                      unitId:
                        row.itemId && row.itemId !== line.itemId
                          ? (lookups.data?.items.find((x) => x.code === row.itemId)?.unit ??
                            line.unitId)
                          : String(row.unitId ?? line.unitId),
                      qtyTransfer: Number(row.qtyTransfer ?? line.qtyTransfer),
                    }
                  : line
              ),
            }))
          }
        />
      }
    />
  );

  const lineFields = (line: InventTransferOrderLine) =>
    lineTab === 'general' ? (
      <>
        <MasterDetailField
          label={label('transferNumber', 'Transfer number')}
          value={document?.transferId}
        />
        <MasterDetailField
          label={label('lineNumber', 'Line number')}
          value={line.lineNum}
          numeric
        />
        <MasterDetailField label={label('itemNumber', 'Item number')} value={line.itemId} />
        <MasterDetailField
          label={label('remaining', 'Remaining')}
          value={remainLabel(line.remainStatus)}
        />
        <MasterDetailField
          label={label('shipmentLotId', 'Shipment lot ID')}
          value={line.inventTransId}
        />
        <MasterDetailField
          label={label('transitShipmentLotId', 'Transit shipment lot ID')}
          value={line.inventTransIdTransitTo}
        />
        <MasterDetailField
          label={label('transitReceiveLotId', 'Transit receive lot ID')}
          value={line.inventTransIdTransitFrom}
        />
        <MasterDetailField
          label={label('receiveLotId', 'Receive lot ID')}
          value={line.inventTransIdReceive}
        />
      </>
    ) : (
      <>
        <MasterDetailField
          label={label('transferQuantity', 'Transfer quantity')}
          value={line.qtyTransfer}
          numeric
        />
        <MasterDetailField
          label={label('shippedQuantity', 'Shipped quantity')}
          value={line.qtyShipped}
          numeric
        />
        <MasterDetailField
          label={label('remainShip', 'Remaining to ship')}
          value={line.qtyRemainShip}
          numeric
        />
        <MasterDetailField
          label={label('receivedQuantity', 'Received quantity')}
          value={line.qtyReceived}
          numeric
        />
        <MasterDetailField
          label={label('remainReceive', 'Remaining to receive')}
          value={line.qtyRemainReceive}
          numeric
        />
      </>
    );
  const lineDetails = fastTab(
    'line-details',
    heading('lineDetails', 'Line details'),
    <MasterDetailLineDetails
      ariaLabel={heading('lineDetails', 'Line details')}
      tabs={[
        { value: 'general', label: heading('general', 'General') },
        { value: 'quantities', label: heading('quantities', 'Ship now / Receive now') },
      ]}
      value={lineTab}
      onChange={setLineTab}
      hasLine={Boolean(selectedLine)}
      emptyLabel={t('inventTransferOrder.selectLine', 'Select a transfer order line.')}
    >
      {selectedLine && lineFields(selectedLine)}
    </MasterDetailLineDetails>
  );

  const sections: DetailSectionConfig[] = [
    ...(saveError ? [fastTab('save-error', '', <Alert severity="error">{saveError}</Alert>)] : []),
    ...(tab === 'header' ? headerSections : [headerSummary, linesSection, lineDetails]),
  ];

  return (
    <MasterDetailPage
      breadcrumb={{
        listPath: INVENTORY_ROUTE_PATHS.TRANSFER_ORDERS,
        labelKey: 'inventTransferOrder.listTitle',
      }}
      records={records}
      selectedId={props.documentId}
      onSelect={(id) => {
        if (!editing && !busy) props.onSelect(id);
      }}
      title={
        document
          ? `${t('inventTransferOrder.title', 'Transfer order')}: ${
              document.transferId || t('inventTransferOrder.newOrder', 'New')
            }`
          : t('common.loading', 'Loading')
      }
      subtitle={t('inventTransferOrder.listTitle', 'Transfer orders')}
      viewLabel={t('common.standardView', 'Standard view')}
      status={document ? statusLabel(status) : undefined}
      loading={loading}
      error={loadError?.message}
      onRetry={refresh}
      onRefresh={refresh}
      filterLabel={t('actions.filter', 'Filter')}
      emptyLabel={t('messages.noRecords', 'No records')}
      editing={editing || busy}
      navigationWidthStorageKey="inventory-transfer-orders"
      backAction={
        <ActionPaneBackButton
          label={t('actions.back', 'Back')}
          onClick={props.onBack}
          disabled={busy}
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
          canEdit={editable && !busy}
          canNew={!busy && !isNew}
          canDelete={!isNew && editable && !busy}
          editing={editing}
          saving={busy}
          onEdit={beginEdit}
          onNew={props.onNew}
          onDelete={() => setDeleting(true)}
          onSave={() => save()}
          onCancel={() => {
            cancel();
            setSelectedLineId(undefined);
            if (isNew) props.onBack();
          }}
        />
      }
      commands={[
        {
          id: 'ship',
          label: t('inventTransferOrder.commands.ship', 'Ship'),
          disabled:
            !props.canEdit || !document || isNew || status !== TRANSFER_STATUS.Created || busy,
          onClick: () => ship('ship'),
        },
        {
          id: 'receive',
          label: t('inventTransferOrder.commands.receive', 'Receive'),
          disabled:
            !props.canEdit || !document || isNew || status !== TRANSFER_STATUS.Shipped || busy,
          onClick: () => ship('receive'),
        },
        {
          id: 'returnShortages',
          label: t('inventTransferOrder.commands.returnShortages', 'Return shortages'),
          disabled: true,
        },
      ]}
      viewTabs={{ value: tab, onChange: (value) => void switchTab(value) }}
      onSearch={() => void onSearch()}
      values={values}
      canEditField={(name) => editable && editing && HEADER_FIELDS.includes(name)}
      onFieldChange={(name: string, value: DetailValue) => {
        const text = String(value ?? '');
        update((current) => ({
          ...current,
          [name]: name.endsWith('Date') ? text.slice(0, 10) : text,
        }));
      }}
      sections={sections}
      recordTableName="InventTransferTable"
      getAuditRecordId={() => document?.recId ?? 0}
      attachments={
        document?.recId && !editing
          ? { refTableId: recordTableId('InventTransferTable'), refRecId: document.recId }
          : undefined
      }
      ribbons={[
        {
          id: 'transfer-order',
          label: t('inventTransferOrder.ribbon.transferOrder', 'Transfer order'),
          groups: [
            {
              id: 'print',
              label: t('inventTransferOrder.ribbon.print', 'Print'),
              actions: [unavailable('transferOverview', 'Transfer overview')],
            },
            {
              id: 'view',
              label: t('inventTransferOrder.ribbon.view', 'View'),
              actions: [
                unavailable('history', 'Transfer order history'),
                unavailable('qualityOrders', 'Quality orders'),
                unavailable('nonConformances', 'Non conformances'),
              ],
            },
            {
              id: 'clean-up',
              label: t('inventTransferOrder.ribbon.cleanUp', 'Clean up'),
              actions: [unavailable('manualCorrection', 'Transfer order manual correction')],
            },
          ],
        },
      ]}
      advancedFilter={{
        title: t('filters.title', 'Filter'),
        fields: [
          {
            id: 'transferId',
            label: label('transferNumber', 'Transfer number'),
            getValue: (record) => record.transferId,
          },
          {
            id: 'from',
            label: label('fromWarehouse', 'From warehouse'),
            getValue: (record) => record.inventLocationIdFrom,
          },
          {
            id: 'to',
            label: label('toWarehouse', 'To warehouse'),
            getValue: (record) => record.inventLocationIdTo,
          },
          {
            id: 'status',
            label: label('transferStatus', 'Transfer status'),
            getValue: (record) => statusLabel(record.transferStatus),
          },
        ],
      }}
      relatedInformation={{
        sections: [
          {
            id: 'transfer',
            label: t('inventTransferOrder.title', 'Transfer order'),
            defaultExpanded: true,
            content: document ? (
              <Box sx={{ fontSize: 12, display: 'grid', gap: 0.5 }}>
                <span>{`${label('fromWarehouse', 'From warehouse')}: ${document.inventLocationIdFrom}`}</span>
                <span>{`${label('toWarehouse', 'To warehouse')}: ${document.inventLocationIdTo}`}</span>
                <span>{`${label('shipDate', 'Ship date')}: ${document.shipDate}`}</span>
                <span>{`${label('receiptDate', 'Receipt date')}: ${document.receiveDate}`}</span>
                <span>{`${heading('transferOrderLines', 'Transfer order lines')}: ${document.lines.length}`}</span>
              </Box>
            ) : null,
          },
        ],
      }}
    >
      <ConfirmationDialog
        open={deleting}
        loading={working}
        onClose={() => setDeleting(false)}
        onConfirm={() => void removeOrder()}
        message={t('inventTransferOrder.confirmDelete', {
          defaultValue:
            'Delete transfer order {{transfer}}? Its planned inventory transactions are removed.',
          transfer: document?.transferId ?? '',
        })}
        confirmLabel={t('actions.delete', 'Delete')}
      />
    </MasterDetailPage>
  );
}
