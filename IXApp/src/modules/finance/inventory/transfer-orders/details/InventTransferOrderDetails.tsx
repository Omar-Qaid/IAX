import React, { useEffect, useMemo, useState } from 'react';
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
  useMasterDetailDocument,
} from '@patterns/master-detail';
import type { DetailSectionConfig, DetailValue } from '@patterns/list-details/types';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { CommitAwareCrudActions } from '@shared/components/action-pane/CommitAwareCrudActions';
import { ActionPaneBackButton } from '@shared/components/action-pane/ActionPaneBackButton';
import { useNotifications } from '@shared/hooks/useNotifications';
import { inventJournalApi } from '../../journal/api/inventJournalApi';
import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';
import {
  inventTransferOrderApi,
  inventTransferOrderSource,
  newTransferLine,
  TRANSFER_STATUS,
  type InventTransferOrderDocument,
  type InventTransferOrderLine,
} from '../api/inventTransferOrderApi';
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

type Option = { code: string; description: string };
const options = (rows: Option[] | undefined) =>
  (rows ?? []).map((x) => ({ value: x.code, label: x.code }));
const HEADER_FIELDS = ['inventLocationIdFrom', 'inventLocationIdTo', 'shipDate', 'receiveDate'];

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
  } = useMasterDetailDocument<InventTransferOrderLine, InventTransferOrderDocument>({
    company: props.company,
    documentId: props.documentId,
    source: inventTransferOrderSource,
    canEdit: props.canEdit,
  });
  const label = (key: string, fallback: string) => t(`inventTransferOrder.fields.${key}`, fallback);
  const heading = (key: string, fallback: string) =>
    t(`inventTransferOrder.groups.${key}`, fallback);
  const [selectedLineId, setSelectedLineId] = useState<string>();
  const [lineTab, setLineTab] = useState('general');
  const [working, setWorking] = useState(false);
  const busy = saving || working;
  const lookups = useQuery({
    queryKey: ['inventory', 'journal', props.company, 'lookups'],
    queryFn: ({ signal }) => inventJournalApi.lookups(signal),
  });

  const remainLabel = (value: number) => (value ? statusLabel(value) : '');
  const isNew = document?.isNew ?? false;
  const status = document?.transferStatus ?? TRANSFER_STATUS.Created;
  const lines = document?.lines ?? [];
  const selectedLine = lines.find((line) => line.id === selectedLineId);
  const productName = (itemId: string) =>
    lookups.data?.items.find((x) => x.code === itemId)?.description ?? '';

  // A new order opens in edit mode, and moves to its number once it is created.
  useEffect(() => {
    if (isNew && !editing && !busy) beginEdit();
  }, [beginEdit, busy, editing, isNew]);
  const { documentId, onCreated } = props;
  useEffect(() => {
    if (document && !document.isNew && document.id !== documentId) onCreated(document.id);
  }, [document, documentId, onCreated]);

  const run = async (action: () => Promise<unknown>, done: string) => {
    setWorking(true);
    try {
      await action();
      notifySuccess(done);
    } catch (error) {
      notifyError(error instanceof Error ? error.message : String(error));
    } finally {
      setWorking(false);
      refresh();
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

  const columns = useMemo<ColumnDef<InventTransferOrderLine>[]>(
    () => [
      {
        field: 'itemId',
        headerName: 'inventTransferOrder.fields.itemNumber',
        width: 130,
        editable: true,
        type: 'singleSelect',
        valueOptions: options(lookups.data?.items),
        getDetailHref: (row) =>
          row.itemId ? INVENTORY_ROUTE_PATHS.releasedProductDetails(row.itemId) : undefined,
      },
      {
        field: 'qtyTransfer',
        headerName: 'inventTransferOrder.fields.transferQuantity',
        width: 110,
        type: 'number',
        align: 'right',
        editable: true,
      },
      {
        field: 'shipDate' as keyof InventTransferOrderLine & string,
        headerName: 'inventTransferOrder.fields.shipDate',
        width: 110,
        valueGetter: () => document?.shipDate ?? '',
      },
      {
        field: 'receiveDate' as keyof InventTransferOrderLine & string,
        headerName: 'inventTransferOrder.fields.receiptDate',
        width: 110,
        valueGetter: () => document?.receiveDate ?? '',
      },
      {
        field: 'productName' as keyof InventTransferOrderLine & string,
        headerName: 'inventTransferOrder.fields.productName',
        minWidth: 200,
        flex: 1,
        valueGetter: ({ row }) => productName(row.itemId),
      },
      {
        field: 'unitId',
        headerName: 'inventTransferOrder.fields.unit',
        width: 80,
        editable: true,
        type: 'singleSelect',
        valueOptions: options(lookups.data?.units),
      },
      {
        field: 'qtyShipped',
        headerName: 'inventTransferOrder.fields.shippedQuantity',
        width: 110,
        type: 'number',
        align: 'right',
      },
      {
        field: 'qtyReceived',
        headerName: 'inventTransferOrder.fields.receivedQuantity',
        width: 110,
        type: 'number',
        align: 'right',
      },
    ],
    // productName reads the same lookups.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [document?.receiveDate, document?.shipDate, lookups.data]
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

  const warehouseOptions = (lookups.data?.warehouses ?? []).map((x) => ({
    value: x.code,
    label: x.description ? `${x.code} - ${x.description}` : x.code,
  }));
  const values = {
    transferId: document?.transferId ?? '',
    transferStatus: statusLabel(status),
    inventLocationIdFrom: document?.inventLocationIdFrom ?? '',
    inventLocationIdTransit: document?.inventLocationIdTransit ?? '',
    inventLocationIdTo: document?.inventLocationIdTo ?? '',
    shipDate: document?.shipDate ?? '',
    receiveDate: document?.receiveDate ?? '',
  };
  const fieldSection = (
    id: string,
    title: string,
    groups: DetailSectionConfig['groups']
  ): DetailSectionConfig => ({
    id,
    title,
    visualVariant: 'legalEntity',
    gridTemplateColumns: 'repeat(5, minmax(150px, 1fr))',
    groups,
  });
  const fromField = {
    name: 'inventLocationIdFrom',
    label: label('fromWarehouse', 'From warehouse'),
    type: 'select' as const,
    options: warehouseOptions,
    masterRoute: INVENTORY_ROUTE_PATHS.WAREHOUSES,
  };
  const toField = {
    ...fromField,
    name: 'inventLocationIdTo',
    label: label('toWarehouse', 'To warehouse'),
  };
  const statusField = {
    name: 'transferStatus',
    label: label('transferStatus', 'Transfer status'),
    type: 'display' as const,
  };
  const dateFields = [
    { name: 'shipDate', label: label('shipDate', 'Ship date'), type: 'date' as const },
    { name: 'receiveDate', label: label('receiptDate', 'Receipt date'), type: 'date' as const },
  ];

  const headerSummary = fieldSection(
    'transfer-order-header',
    heading('transferOrderHeader', 'Transfer order header'),
    [
      {
        id: 'overview',
        title: heading('overview', 'Overview'),
        fields: [
          {
            name: 'transferId',
            label: label('transferNumber', 'Transfer number'),
            type: 'display',
          },
        ],
      },
      { id: 'from', fields: [fromField] },
      { id: 'to', fields: [toField] },
      { id: 'dates', fields: dateFields },
      { id: 'status', title: heading('status', 'Status'), fields: [statusField] },
    ]
  );
  const headerSections: DetailSectionConfig[] = [
    fieldSection('general', heading('general', 'General'), [
      { id: 'status', title: heading('status', 'Status'), fields: [statusField] },
      {
        id: 'transferOrder',
        title: heading('transferOrder', 'Transfer order'),
        fields: [
          {
            name: 'transferId',
            label: label('transferNumber', 'Transfer number'),
            type: 'display',
          },
        ],
      },
      { id: 'from', fields: [fromField] },
      {
        id: 'transit',
        fields: [
          {
            name: 'inventLocationIdTransit',
            label: label('transitWarehouse', 'Transit warehouse'),
            type: 'display',
          },
        ],
      },
      { id: 'to', fields: [toField] },
    ]),
    fieldSection('delivery', heading('delivery', 'Delivery'), [
      { id: 'dates', title: heading('delivery', 'Delivery'), fields: dateFields },
    ]),
  ];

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
          disabled: !isNew || !editing || busy,
          onClick: () => void addLine(),
        },
        {
          id: 'remove',
          label: t('actions.remove', 'Remove'),
          icon: <DeleteOutlineIcon />,
          disabled: !isNew || !editing || busy || !selectedLine,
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
          canEdit={props.canEdit && isNew}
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
    ...(!isNew && document
      ? [
          fastTab(
            'read-only',
            '',
            <Typography variant="body2" color="text.secondary">
              {t(
                'inventTransferOrder.createdReadOnly',
                'A created transfer order changes by shipping and receiving.'
              )}
            </Typography>
          ),
        ]
      : []),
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
          canEdit={isNew && !busy}
          canNew={!busy && !isNew}
          canDelete={false}
          editing={editing}
          saving={busy}
          onEdit={beginEdit}
          onNew={props.onNew}
          onDelete={() => undefined}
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
          disabled: !document || isNew || status !== TRANSFER_STATUS.Created || busy,
          onClick: () => ship('ship'),
        },
        {
          id: 'receive',
          label: t('inventTransferOrder.commands.receive', 'Receive'),
          disabled: !document || isNew || status !== TRANSFER_STATUS.Shipped || busy,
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
      canEditField={(name) => isNew && editing && HEADER_FIELDS.includes(name)}
      onFieldChange={(name: string, value: DetailValue) => {
        const text = String(value ?? '');
        update((current) => ({
          ...current,
          [name]: name.endsWith('Date') ? text.slice(0, 10) : text,
        }));
      }}
      sections={sections}
      recordTableName="InventTransferTable"
    />
  );
}
