import React, { useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { SimpleListPage, type EnterpriseListConfig } from '@patterns/simple-list/SimpleListPage';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useNotifications } from '@shared/hooks/useNotifications';
import { transferOrderRibbonGroups } from '../components/transferOrderRibbonGroups';
import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';
import {
  inventTransferOrderApi,
  NEW_TRANSFER_ID,
  TRANSFER_STATUS,
  type InventTransferOrderListRow,
} from '../api/inventTransferOrderApi';
import { useTransferStatusLabel } from '../components/useTransferStatusLabel';
import { errorMessage, errorMessageOrNull } from '@core/errors/errorMessage';

interface TransferOrderRow extends InventTransferOrderListRow {
  id: string;
  statusLabel: string;
}

/** D365 Inventory management > Outbound orders > Transfer order (InventTransferOrders list page). */
export function InventTransferOrderListPage(): React.ReactElement {
  const { t } = useAppTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const company = useCompanyStore((state) => state.currentCompany);
  const { notifySuccess, notifyError } = useNotifications();
  const statusLabel = useTransferStatusLabel();
  const posting = useRef(false);
  const [busy, setBusy] = useState(false);
  const orders = useQuery({
    queryKey: ['inventory', 'transfer-orders', company, 'list-page'],
    queryFn: ({ signal }) => inventTransferOrderApi.list(signal),
  });
  const rows = useMemo<TransferOrderRow[]>(
    () =>
      (orders.data ?? []).map((x) => ({
        ...x,
        id: x.transferId,
        statusLabel: statusLabel(x.transferStatus),
      })),
    [orders.data, statusLabel]
  );

  const label = (key: string, fallback: string) => t(`inventTransferOrder.fields.${key}`, fallback);
  const columns = useMemo<ColumnDef<TransferOrderRow>[]>(
    () => [
      {
        field: 'transferId',
        headerName: label('transferNumber', 'Transfer number'),
        width: 120,
        pinned: 'left',
        getDetailHref: (row) => INVENTORY_ROUTE_PATHS.transferOrder(row.transferId),
      },
      { field: 'statusLabel', headerName: label('transferStatus', 'Transfer status'), width: 135 },
      {
        field: 'inventLocationIdFrom',
        preview: { entity: 'inventLocation' },
        headerName: label('fromWarehouse', 'From warehouse'),
        width: 135,
      },
      {
        field: 'inventLocationIdTo',
        preview: { entity: 'inventLocation' },
        headerName: label('toWarehouse', 'To warehouse'),
        width: 135,
      },
      { field: 'shipDate', headerName: label('shipDate', 'Ship date'), width: 135, type: 'date' },
      {
        field: 'receiveDate',
        headerName: label('receiptDate', 'Receipt date'),
        width: 135,
        type: 'date',
      },
    ],
    // label only reads t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t]
  );

  const post = async (row: TransferOrderRow, action: 'ship' | 'receive') => {
    if (posting.current) return;
    posting.current = true;
    setBusy(true);
    try {
      const order = await inventTransferOrderApi.get(row.transferId);
      await inventTransferOrderApi.post(order, action);
      notifySuccess(
        action === 'ship'
          ? t('inventTransferOrder.messages.shipped', 'Transfer order {{id}} shipped.', {
              id: row.transferId,
            })
          : t('inventTransferOrder.messages.received', 'Transfer order {{id}} received.', {
              id: row.transferId,
            })
      );
    } catch (error) {
      notifyError(errorMessage(error));
    } finally {
      try {
        await queryClient.invalidateQueries({ queryKey: ['inventory', 'transfer-orders'] });
      } finally {
        posting.current = false;
        setBusy(false);
      }
    }
  };

  const config: EnterpriseListConfig<TransferOrderRow> = {
    titleIsView: true,
    showSearchCommand: true,
    contextLabel: t('inventTransferOrder.listTitle', 'Transfer orders'),
    searchFields: [
      { field: 'transferId', label: label('transferNumber', 'Transfer number') },
      { field: 'inventLocationIdFrom', label: label('fromWarehouse', 'From warehouse') },
      { field: 'inventLocationIdTo', label: label('toWarehouse', 'To warehouse') },
    ],
    crud: {
      editPermission: PERMISSIONS.INVENTORY_TRANSACTION_EDIT,
      newPermission: PERMISSIONS.INVENTORY_TRANSACTION_CREATE,
      deletePermission: PERMISSIONS.INVENTORY_TRANSACTION_DELETE,
      onEdit: (row) => navigate(INVENTORY_ROUTE_PATHS.transferOrder(row.transferId)),
      onNew: () => navigate(INVENTORY_ROUTE_PATHS.transferOrder(NEW_TRANSFER_ID)),
      // Created transfer orders carry their pending inventory transactions; they are not deleted here.
      canDelete: () => false,
    },
    // D365 action tabs: Transfer order, Ship, Receive and Return shortages.
    getCommands: (row) => [
      {
        id: 'transferOrder',
        label: t('inventTransferOrder.ribbon.transferOrder', 'Transfer order'),
        groups: transferOrderRibbonGroups(t),
      },
      {
        id: 'ship',
        label: t('inventTransferOrder.commands.ship', 'Ship'),
        permission: PERMISSIONS.INVENTORY_TRANSACTION_EDIT,
        requiresSelection: true,
        disabled: busy || !row || row.transferStatus !== TRANSFER_STATUS.Created,
        onClick: () => row && void post(row, 'ship'),
      },
      {
        id: 'receive',
        label: t('inventTransferOrder.commands.receive', 'Receive'),
        permission: PERMISSIONS.INVENTORY_TRANSACTION_EDIT,
        requiresSelection: true,
        disabled: busy || !row || row.transferStatus !== TRANSFER_STATUS.Shipped,
        onClick: () => row && void post(row, 'receive'),
      },
      {
        id: 'returnShortages',
        label: t('inventTransferOrder.commands.returnShortages', 'Return shortages'),
        disabled: true,
      },
    ],
  };

  return (
    <SimpleListPage
      title={t('inventTransferOrder.listTitle', 'Transfer orders')}
      enterpriseConfig={config}
      dataSource={{ type: 'controlled', rows, refresh: () => void orders.refetch() }}
      columns={columns}
      loading={orders.isLoading}
      error={errorMessageOrNull(orders.error)}
      onRetry={() => orders.refetch()}
      dataGridProps={{ storageKey: 'inventory.transfer-orders' }}
    />
  );
}
