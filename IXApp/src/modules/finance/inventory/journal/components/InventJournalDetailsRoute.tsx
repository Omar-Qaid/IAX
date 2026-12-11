import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { PERMISSIONS } from '@core/permissions/permissions';
import type { InventJournalTransMovementApi } from '../api/inventJournalTransMovementApi';
import { InventJournalTransMovementDetails } from '../details/InventJournalTransMovementDetails';
import { InventJournalCreateForKind } from './InventJournalCreateForKind';
import type { InventJournalKind } from './inventJournalKinds';

/** Route entry of an inventory journal's lines page: `/inventory/<journal page>/:journalId`. */
export function InventJournalDetailsRoute({
  kind,
  source,
}: {
  kind: InventJournalKind;
  source: InventJournalTransMovementApi;
}): React.ReactElement {
  const { journalId = '' } = useParams();
  const navigate = useNavigate();
  const company = useCompanyStore((state) => state.currentCompany);
  const { hasPermission } = useAuth();
  const [creating, setCreating] = useState(false);
  return (
    <>
      <InventJournalTransMovementDetails
        key={JSON.stringify([company, journalId])}
        kind={kind}
        company={company}
        documentId={journalId}
        source={source}
        canEdit={hasPermission(PERMISSIONS.INVENTORY_TRANSACTION_EDIT)}
        listPath={kind.listPath}
        onSelect={(id) => navigate(kind.detailPath(id))}
        onBack={() => navigate(kind.listPath)}
        onNew={() => setCreating(true)}
      />
      <InventJournalCreateForKind
        kind={kind}
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(journal) => {
          setCreating(false);
          navigate(kind.detailPath(journal.journalId));
        }}
      />
    </>
  );
}
