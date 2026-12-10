import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { PartyStatisticsPage } from '@modules/Shared/components/party-statistics/PartyStatisticsPage';
import { partyStatisticsApi } from '@modules/Shared/components/party-statistics';

/** Customer > Balance > Statistics (D365 CustStatistics): invoice, payment and period statistics of one account. Read only. */
export function CustStatistics(): React.ReactElement {
  const { accountNum = '' } = useParams<{ accountNum: string }>();
  const company = useCompanyStore((state) => state.currentCompany);
  const query = useQuery({
    queryKey: ['party-statistics', 'customer', company, accountNum],
    queryFn: ({ signal }) => partyStatisticsApi.load('customer', accountNum, signal),
    enabled: Boolean(company && accountNum),
  });
  return (
    <PartyStatisticsPage
      statistics={query.data}
      loading={query.isFetching}
      error={query.error?.message}
      refresh={() => void query.refetch()}
    />
  );
}
