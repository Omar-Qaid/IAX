import React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { UndoSettlementDrawer } from '@modules/Shared/components/party-settlement';
import { CustRefundDrawer } from '../../payment/components/CustRefundDrawer';
import { ACCOUNTS_RECEIVABLE_ROUTE_PATHS as paths } from '../../routes/accountsReceivableRoutePaths';

export interface CustomerOperation {
  company: string;
  accountNum: string;
  action: 'refund' | 'undo';
}
export function CustomerOperationDrawer({
  operation,
  onClose,
}: {
  operation: CustomerOperation | null;
  onClose: () => void;
}) {
  const company = useCompanyStore((s) => s.currentCompany);
  const cache = useQueryClient();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  if (!operation || operation.company !== company) return null;
  if (operation.action === 'refund')
    return (
      <CustRefundDrawer
        key={`${company}:${operation.accountNum}`}
        accountNum={operation.accountNum}
        onClose={onClose}
      />
    );
  return (
    <UndoSettlementDrawer
      key={`${company}:${operation.accountNum}`}
      open
      role="customer"
      accountNum={operation.accountNum}
      canReverse={hasPermission(PERMISSIONS.CUSTOMER_PAYMENT_POST)}
      onClose={onClose}
      onReversed={() => {
        void cache.invalidateQueries({ predicate: (q) => q.queryKey.includes(company) });
      }}
      onSettlementHistory={() => navigate(paths.custSettlement(operation.accountNum))}
    />
  );
}
