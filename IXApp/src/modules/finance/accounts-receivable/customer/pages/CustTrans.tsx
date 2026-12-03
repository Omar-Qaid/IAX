import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { customerTransactionQueryKeys } from '../../queries/accountsReceivableQueryKeys';
import { customerTransactionsApi } from '../api/customerTransactionsApi';
import { CustomerTransactionsList } from '../components/CustomerTransactionsList';

/** Customer > Transactions: the customer's CustTrans in the current company (D365 CustTrans form). */
export function CustTrans(): React.ReactElement {
  const { accountNum = '' } = useParams<{ accountNum: string }>();
  const company = useCompanyStore((state) => state.currentCompany);
  const query = useQuery({
    queryKey: customerTransactionQueryKeys.list(company, accountNum),
    queryFn: ({ signal }) => customerTransactionsApi.load(accountNum, signal),
    enabled: Boolean(accountNum),
  });
  return (
    <CustomerTransactionsList
      accountNum={accountNum}
      transactions={query.data}
      loading={query.isPending}
      error={query.error?.message}
      refresh={() => void query.refetch()}
      storageKey="accounts-receivable.customer-transactions.reference-view"
    />
  );
}
