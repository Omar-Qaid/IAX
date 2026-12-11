import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { SettlementHistoryPage } from '@modules/Shared/components/party-settlement/SettlementHistoryPage';
import { partySettlementApi } from '@modules/Shared/components/party-settlement';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../../general-ledger/routes/generalLedgerRoutePaths';

/**
 * Customer > Transactions > Settlement > Settlement history (D365 CustSettlement): the settlements
 * of one customer transaction, or of the whole account when no transaction is given. Read-only.
 */
export function CustSettlement(): React.ReactElement {
  const { accountNum = '' } = useParams<{ accountNum: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const company = useCompanyStore((state) => state.currentCompany);
  const transRecId = Number(searchParams.get('transRecId')) || undefined;
  const query = useQuery({
    queryKey: ['party-settlements', 'customer', company, accountNum, 'history', transRecId ?? 0],
    queryFn: ({ signal }) =>
      partySettlementApi.settlements('customer', accountNum, { transRecId }, signal),
    enabled: Boolean(company && accountNum),
  });
  return (
    <SettlementHistoryPage
      role="customer"
      subject={searchParams.get('subject') || accountNum}
      rows={query.data}
      loading={query.isFetching}
      error={query.error?.message}
      refresh={() => void query.refetch()}
      onSettlementVoucher={(row) =>
        navigate(
          `${GENERAL_LEDGER_ROUTE_PATHS.VOUCHER_TRANSACTIONS}?voucher=${encodeURIComponent(row.settlementVoucher)}`
        )
      }
    />
  );
}
