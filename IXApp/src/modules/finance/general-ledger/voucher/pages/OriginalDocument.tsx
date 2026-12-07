import React from 'react';
import { Alert } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import { ActionPaneButton } from '@shared/components/action-pane/ActionPaneButton';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { custInvoiceJournalApi } from '../../../accounts-receivable/invoice/api/custInvoiceJournalApi';
import { ACCOUNTS_RECEIVABLE_ROUTE_PATHS } from '../../../accounts-receivable/routes/accountsReceivableRoutePaths';

interface OriginalDocumentRow {
  id: string;
  kind: 'orderInvoice' | 'salesOrder';
  documentNumber: string;
  description: string;
  amount: number;
  accountType: 'customer' | 'salesOrder';
  voucher: string;
}

/**
 * D365 Original document: the documents behind a posted voucher. A customer invoice lists the
 * invoice itself and, when it was invoiced from a sales order, that order. Read only.
 */
export function OriginalDocument(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  const [params] = useSearchParams();
  return <CompanyOriginalDocument key={`${company}:${params.get('voucher') ?? ''}`} />;
}

function CompanyOriginalDocument(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const voucher = searchParams.get('voucher') ?? '';
  const { hasPermission } = useAuth();
  const permitted = hasPermission(PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW);
  const { t, isRtl } = useAppTranslation();
  const [selected, setSelected] = React.useState<OriginalDocumentRow | null>(null);
  // The invoice journal API lists every posted invoice; the voucher is matched here, as the
  // Invoice journal page itself does for ?voucher=.
  const query = useQuery({
    queryKey: ['cust-invoice-journal', company],
    queryFn: ({ signal }) => custInvoiceJournalApi.load(signal),
    enabled: permitted && Boolean(company) && Boolean(voucher),
  });
  if (!permitted) return <Alert severity="warning">{t('partyBalance.accessDenied')}</Alert>;

  const number = new Intl.NumberFormat(isRtl ? 'ar-SA' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const rows: OriginalDocumentRow[] = (query.data ?? [])
    .filter((invoice) => invoice.ledgerVoucher === voucher)
    .flatMap((invoice) => [
      {
        id: `invoice-${invoice.recId}`,
        kind: 'orderInvoice' as const,
        documentNumber: invoice.invoiceId,
        description: invoice.invoiceAccount,
        amount: invoice.invoiceAmount,
        accountType: 'customer' as const,
        voucher: invoice.ledgerVoucher,
      },
      ...(invoice.salesId
        ? [
            {
              id: `order-${invoice.recId}`,
              kind: 'salesOrder' as const,
              documentNumber: invoice.salesId,
              description: invoice.invoiceAccount,
              amount: 0,
              accountType: 'salesOrder' as const,
              voucher: invoice.ledgerVoucher,
            },
          ]
        : []),
    ]);
  const columns: ColumnDef<OriginalDocumentRow>[] = [
    {
      field: 'kind',
      headerName: t('originalDocument.fields.originalDocument'),
      width: 200,
      valueGetter: ({ row }) => t(`originalDocument.kinds.${row.kind}`),
    },
    {
      field: 'documentNumber',
      headerName: t('originalDocument.fields.documentNumber'),
      width: 200,
    },
    { field: 'description', headerName: t('originalDocument.fields.description'), width: 200 },
    {
      field: 'amount',
      headerName: t('originalDocument.fields.amount'),
      width: 140,
      align: 'right',
      renderCell: ({ row }) => number.format(row.amount),
    },
    {
      field: 'accountType',
      headerName: t('originalDocument.fields.accountType'),
      width: 160,
      valueGetter: ({ row }) => t(`originalDocument.accountTypes.${row.accountType}`),
    },
  ];

  return (
    <SimpleListPage<OriginalDocumentRow>
      title={t('originalDocument.title')}
      recordTableName="CustInvoiceJour"
      actionPane={
        <>
          <ActionPaneButton
            label={t('originalDocument.actions.viewDetails')}
            disabled={selected?.kind !== 'orderInvoice'}
            onClick={() =>
              navigate(
                `${ACCOUNTS_RECEIVABLE_ROUTE_PATHS.CUST_INVOICE_JOURNAL}?voucher=${encodeURIComponent(selected?.voucher ?? '')}`
              )
            }
          />
          <ActionPaneButton
            label={t('originalDocument.actions.printPreview')}
            disabled
            tooltip={t('common.notAvailableYet')}
          />
        </>
      }
      enterpriseConfig={{
        titleIsView: true,
        readOnly: true,
        contextLabel: t('originalDocument.title'),
      }}
      columns={columns}
      dataSource={{ type: 'controlled', rows, refresh: () => void query.refetch() }}
      loading={query.isFetching}
      error={
        !voucher ? t('originalDocument.noVoucher') : query.isError ? query.error.message : null
      }
      onRetry={() => void query.refetch()}
      dataGridProps={{
        showCellBorders: false,
        showColumnBorders: false,
        storageKey: 'general-ledger.original-document',
        selectionMode: 'single',
        selectedIds: selected ? [selected.id] : [],
        onSelectionChange: (ids) =>
          setSelected(rows.find((row) => row.id === String(ids[0])) ?? null),
      }}
    />
  );
}
