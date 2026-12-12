import React from 'react';
import { Alert, Box, FormControlLabel, Switch } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import { ActionPaneButton } from '@shared/components/action-pane/ActionPaneButton';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../../general-ledger/routes/generalLedgerRoutePaths';
import { ACCOUNTS_RECEIVABLE_ROUTE_PATHS } from '../../routes/accountsReceivableRoutePaths';
import { custInvoiceJournalApi, type CustOpenInvoiceRecord } from '../api/custInvoiceJournalApi';
import { CustInvoiceTotalsDrawer } from '../components/CustInvoiceTotalsDrawer';

type Row = CustOpenInvoiceRecord & { id: string };

/** D365 Accounts receivable > Invoices > Open customer invoices (CustOpenInvoicesListPage). */
export function CustOpenInvoices(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const permitted = hasPermission(PERMISSIONS.SALES_ORDER_VIEW);
  const { t, isRtl } = useAppTranslation();
  const [includeCreditNotes, setIncludeCreditNotes] = React.useState(false);
  const [selected, setSelected] = React.useState<Row | null>(null);
  const [totalsOpen, setTotalsOpen] = React.useState(false);
  const query = useQuery({
    queryKey: ['cust-open-invoices', company, includeCreditNotes],
    queryFn: ({ signal }) => custInvoiceJournalApi.loadOpen(includeCreditNotes, signal),
    enabled: permitted && Boolean(company),
  });
  if (!permitted) return <Alert severity="warning">{t('partyBalance.accessDenied')}</Alert>;

  const label = (key: string) => t(`custOpenInvoices.${key}`);
  const action = (key: string) => t(`custInvoiceJournal.actions.${key}`);
  const number = new Intl.NumberFormat(isRtl ? 'ar-SA' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const amount = (field: keyof CustOpenInvoiceRecord, header: string): ColumnDef<Row> => ({
    field,
    headerName: header,
    width: 140,
    align: 'right',
    renderCell: ({ row }) => number.format(Number(row[field] ?? 0)),
  });
  const columns: ColumnDef<Row>[] = [
    { field: 'invoice', headerName: t('custInvoiceJournal.invoice'), width: 150 },
    {
      preview: { entity: 'customer' },
      field: 'accountNum',
      headerName: label('customerAccount'),
      width: 130,
    },
    { field: 'name', headerName: t('custInvoiceJournal.name'), width: 190 },
    {
      field: 'transDate',
      headerName: t('custInvoiceJournal.date'),
      width: 120,
      valueGetter: ({ row }) => row.transDate?.slice(0, 10),
    },
    {
      field: 'dueDate',
      headerName: label('dueDate'),
      width: 120,
      valueGetter: ({ row }) => row.dueDate?.slice(0, 10),
    },
    amount('invoiceAmount', label('invoiceAmount')),
    {
      preview: { entity: 'currency' },
      field: 'currencyCode',
      headerName: t('custInvoiceJournal.currency'),
      width: 90,
    },
    amount('payments', label('payments')),
    { ...amount('amountNotSettled', label('amountNotSettled')), aggregate: 'sum' },
    { field: 'department', headerName: label('department'), width: 110 },
    { field: 'costCenter', headerName: label('costCenter'), width: 110 },
    { field: 'worker', headerName: t('custInvoiceJournal.workerId'), width: 120 },
    { field: 'workerName', headerName: t('custInvoiceJournal.workerName'), width: 200 },
  ];
  const rows = (query.data ?? []).map((row) => ({ ...row, id: String(row.openRecId) }));
  const actionPane = (
    <>
      <ActionPaneButton
        label={action('totals')}
        disabled={!selected?.journal}
        onClick={() => setTotalsOpen(true)}
      />
      <ActionPaneButton
        label={label('vouchers')}
        disabled={!selected?.voucher}
        onClick={() =>
          navigate(
            `${GENERAL_LEDGER_ROUTE_PATHS.VOUCHER_TRANSACTIONS}?voucher=${encodeURIComponent(
              selected?.voucher ?? ''
            )}&reference=${encodeURIComponent(
              selected ? `${selected.invoice} : ${selected.accountNum}` : ''
            )}`
          )
        }
      />
      <ActionPaneButton
        label={action('transactions')}
        disabled={!selected?.accountNum}
        onClick={() =>
          navigate(
            ACCOUNTS_RECEIVABLE_ROUTE_PATHS.CUST_TRANS.replace(
              ':accountNum',
              encodeURIComponent(selected?.accountNum ?? '')
            )
          )
        }
      />
      <ActionPaneButton
        label={label('settleOpenTransactions')}
        disabled={!selected?.accountNum}
        onClick={() =>
          navigate(
            ACCOUNTS_RECEIVABLE_ROUTE_PATHS.CUSTOMER_OPEN_TRANSACTIONS.replace(
              ':accountNum',
              encodeURIComponent(selected?.accountNum ?? '')
            )
          )
        }
      />
    </>
  );

  return (
    <SimpleListPage<Row>
      title={label('title')}
      recordTableName="CustTransOpen"
      actionPane={actionPane}
      enterpriseConfig={{
        readOnly: true,
        getAuditRecordId: (row) => row.openRecId,
        getRecordTitle: (row) => `${row.invoice} : ${row.name}`,
        contextLabel: label('title'),
      }}
      filterBar={
        <Box sx={{ mx: { xs: 1, sm: 2.5 }, mt: 1 }}>
          <FormControlLabel
            labelPlacement="top"
            sx={{ alignItems: 'flex-start', ml: 0 }}
            label={label('includeCreditNotes')}
            control={
              <Switch
                size="small"
                checked={includeCreditNotes}
                onChange={(event) => setIncludeCreditNotes(event.target.checked)}
              />
            }
          />
        </Box>
      }
      columns={columns}
      dataSource={{ type: 'controlled', rows, refresh: () => void query.refetch() }}
      loading={query.isFetching}
      error={query.isError ? query.error.message : null}
      onRetry={() => void query.refetch()}
      dataGridProps={{
        storageKey: 'accounts-receivable.cust-open-invoices',
        selectionMode: 'single',
        selectedIds: selected ? [selected.id] : [],
        onSelectionChange: (ids) =>
          setSelected(rows.find((row) => row.id === String(ids[0])) ?? null),
      }}
      dialogs={
        selected?.journal ? (
          <CustInvoiceTotalsDrawer
            open={totalsOpen}
            onClose={() => setTotalsOpen(false)}
            invoice={selected.journal}
          />
        ) : undefined
      }
    />
  );
}
