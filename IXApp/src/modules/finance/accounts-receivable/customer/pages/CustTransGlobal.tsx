import React from 'react';
import { Checkbox, ListItemText, MenuItem, TextField } from '@mui/material';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { customerTransactionQueryKeys } from '../../queries/accountsReceivableQueryKeys';
import { customerTransactionsApi } from '../api/customerTransactionsApi';
import { CustomerTransactionsList } from '../components/CustomerTransactionsList';

/**
 * Customer > Global transactions: the transactions of every customer account that shares the
 * customer's party, in the legal entities chosen in the Company filter (all of them by default).
 */
export function CustTransGlobal(): React.ReactElement {
  const { accountNum = '' } = useParams<{ accountNum: string }>();
  const company = useCompanyStore((state) => state.currentCompany);
  const { t } = useAppTranslation();
  /** null until the user picks legal entities: the server then reads all that the user may see. */
  const [companies, setCompanies] = React.useState<string[] | null>(null);
  const query = useQuery({
    queryKey: customerTransactionQueryKeys.global(company, accountNum, companies),
    queryFn: ({ signal }) =>
      customerTransactionsApi.loadGlobal(accountNum, companies ?? [], signal),
    // With every legal entity cleared there is nothing to read.
    enabled: Boolean(accountNum) && companies?.length !== 0,
    placeholderData: keepPreviousData,
  });
  const [available, setAvailable] = React.useState<string[]>([]);
  const loadedCompanies = query.data?.companies;
  React.useEffect(() => {
    if (loadedCompanies) setAvailable(loadedCompanies);
  }, [loadedCompanies]);
  const selected = companies ?? query.data?.selectedCompanies ?? [];
  const companyFilter = (
    <TextField
      select
      size="small"
      label={t('customerInquiry.company')}
      value={selected}
      sx={{ minWidth: 200, maxWidth: 280 }}
      slotProps={{
        select: {
          multiple: true,
          renderValue: (value) => (value as string[]).join(';'),
        },
      }}
      onChange={(event) => {
        const value = event.target.value as unknown as string[] | string;
        setCompanies(typeof value === 'string' ? value.split(';') : value);
      }}
    >
      {available.map((code) => (
        <MenuItem key={code} value={code} dense>
          <Checkbox size="small" checked={selected.includes(code)} sx={{ p: 0.5, mr: 1 }} />
          <ListItemText primary={code} />
        </MenuItem>
      ))}
    </TextField>
  );
  return (
    <CustomerTransactionsList
      accountNum={accountNum}
      global
      transactions={companies?.length === 0 ? [] : query.data?.rows}
      loading={
        companies?.length !== 0 &&
        (query.isPending || (query.isFetching && query.isPlaceholderData))
      }
      error={query.error?.message}
      refresh={() => void query.refetch()}
      storageKey="accounts-receivable.customer-global-transactions.reference-view"
      leadingFilters={companyFilter}
    />
  );
}
