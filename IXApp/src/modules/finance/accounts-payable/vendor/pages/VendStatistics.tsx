import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { PartyStatisticsPage } from '@modules/Shared/components/party-statistics/PartyStatisticsPage';
import { partyStatisticsApi } from '@modules/Shared/components/party-statistics';

/** Vendor statistics: invoice, payment and period statistics of one account. Read only. */
export function VendStatistics(): React.ReactElement {
  const { accountNum = '' } = useParams<{ accountNum: string }>();
  const company = useCompanyStore((state) => state.currentCompany);
  const query = useQuery({
    queryKey: ['party-statistics', 'vendor', company, accountNum],
    queryFn: ({ signal }) => partyStatisticsApi.load('vendor', accountNum, signal),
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
