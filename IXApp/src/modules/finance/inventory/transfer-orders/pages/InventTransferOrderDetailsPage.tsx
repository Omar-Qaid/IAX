import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { PERMISSIONS } from '@core/permissions/permissions';
import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';
import { NEW_TRANSFER_ID } from '../api/inventTransferOrderApi';
import { InventTransferOrderDetails } from '../details/InventTransferOrderDetails';

/** Route entry: /inventory/transfer-orders/:transferId (`new` composes a new order). */
export function InventTransferOrderDetailsPage(): React.ReactElement {
  const { transferId = '' } = useParams();
  const navigate = useNavigate();
  const company = useCompanyStore((state) => state.currentCompany);
  const { hasPermission } = useAuth();
  return (
    <InventTransferOrderDetails
      key={JSON.stringify([company, transferId])}
      company={company}
      documentId={transferId}
      canEdit={hasPermission(
        transferId === NEW_TRANSFER_ID
          ? PERMISSIONS.INVENTORY_TRANSACTION_CREATE
          : PERMISSIONS.INVENTORY_TRANSACTION_EDIT
      )}
      onSelect={(id) => navigate(INVENTORY_ROUTE_PATHS.transferOrder(id))}
      onBack={() => navigate(INVENTORY_ROUTE_PATHS.TRANSFER_ORDERS)}
      onNew={() => navigate(INVENTORY_ROUTE_PATHS.transferOrder(NEW_TRANSFER_ID))}
      onCreated={(id) => navigate(INVENTORY_ROUTE_PATHS.transferOrder(id), { replace: true })}
    />
  );
}
