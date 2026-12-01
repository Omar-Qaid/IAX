import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { PERMISSIONS } from '@core/permissions/permissions';
import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';
import { inventJournalTransMovementApi } from '../api/inventJournalTransMovementApi';
import { MovementJournalCreateDialog } from '../components/MovementJournalCreateDialog';
import { InventJournalTransMovementDetails } from '../details/InventJournalTransMovementDetails';

/** Route entry: /inventory/InventJournalTransMovement/:journalId. */
export function InventJournalTransMovementDetailsPage(): React.ReactElement {
  const { journalId = '' } = useParams();
  const navigate = useNavigate();
  const company = useCompanyStore((state) => state.currentCompany);
  const { hasPermission } = useAuth();
  const [creating, setCreating] = useState(false);
  return (
    <>
      <InventJournalTransMovementDetails
        key={JSON.stringify([company, journalId])}
        company={company}
        documentId={journalId}
        source={inventJournalTransMovementApi}
        canEdit={hasPermission(PERMISSIONS.INVENTORY_TRANSACTION_EDIT)}
        listPath={INVENTORY_ROUTE_PATHS.MOVEMENT_JOURNALS}
        onSelect={(id) => navigate(INVENTORY_ROUTE_PATHS.movementJournal(id))}
        onBack={() => navigate(INVENTORY_ROUTE_PATHS.MOVEMENT_JOURNALS)}
        onNew={() => setCreating(true)}
      />
      <MovementJournalCreateDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(journal) => {
          setCreating(false);
          navigate(INVENTORY_ROUTE_PATHS.movementJournal(journal.journalId));
        }}
      />
    </>
  );
}
