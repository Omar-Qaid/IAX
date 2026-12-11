import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { PartyAgingStatisticsPage } from '@modules/Shared/components/party-aging/PartyAgingStatisticsPage';
import { partyAgingApi, type PartyAgingCriteria } from '@modules/Shared/components/party-aging';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../../general-ledger/routes/generalLedgerRoutePaths';

/** Vendor aging statistics (D365 CustVendAgingStatistics): a vendor's open balance by aging period. Read only. */
export function VendAgingStatistics(): React.ReactElement {
  const { accountNum = '' } = useParams<{ accountNum: string }>();
  const navigate = useNavigate();
  const company = useCompanyStore((state) => state.currentCompany);
  const [criteria, setCriteria] = useState<PartyAgingCriteria>('TransactionDate');
  const query = useQuery({
    queryKey: ['party-aging', 'vendor', company, accountNum, criteria],
    queryFn: ({ signal }) => partyAgingApi.load('vendor', accountNum, criteria, signal),
    enabled: Boolean(company && accountNum),
  });
  return (
    <PartyAgingStatisticsPage
      aging={query.data}
      loading={query.isFetching}
      error={query.error?.message}
      refresh={() => void query.refetch()}
      criteria={criteria}
      onCriteriaChange={setCriteria}
      onTransactions={
        accountNum ? () => navigate(GENERAL_LEDGER_ROUTE_PATHS.vendTrans(accountNum)) : undefined
      }
    />
  );
}
