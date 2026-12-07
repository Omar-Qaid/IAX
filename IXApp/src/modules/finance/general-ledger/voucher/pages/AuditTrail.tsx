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
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../routes/generalLedgerRoutePaths';
import { auditTrailApi, type AuditTrailRecord } from '../api/ledgerTransVoucherApi';

type Row = AuditTrailRecord & { id: string };

/** D365 Audit trail (TransactionLog): the postings that created a voucher. Read only. */
export function AuditTrail(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const voucher = searchParams.get('voucher') ?? '';
  const transDate = searchParams.get('transDate');
  const reference = searchParams.get('reference');
  const { hasPermission } = useAuth();
  const permitted = hasPermission(PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW);
  const { t, isRtl } = useAppTranslation();
  const tr = t as (key: string, fallback?: string) => string;
  const query = useQuery({
    queryKey: ['audit-trail', company, voucher, transDate],
    queryFn: ({ signal }) => auditTrailApi.load(voucher, transDate, signal),
    enabled: permitted && Boolean(company) && Boolean(voucher),
  });
  if (!permitted) return <Alert severity="warning">{t('partyBalance.accessDenied')}</Alert>;

  const dateTime = new Intl.DateTimeFormat(isRtl ? 'ar-SA' : 'en-US', {
    dateStyle: 'short',
    timeStyle: 'medium',
  });
  const type = (value: string) => tr(`auditTrail.types.${value}`, value);
  const columns: ColumnDef<Row>[] = [
    {
      field: 'createdId',
      headerName: t('auditTrail.fields.createdId'),
      width: 120,
      align: 'right',
    },
    {
      field: 'type',
      headerName: t('auditTrail.fields.type'),
      width: 200,
      valueGetter: ({ row }) => type(row.type),
    },
    {
      field: 'description',
      headerName: t('auditTrail.fields.description'),
      width: 150,
      valueGetter: ({ row }) => row.description || type(row.type),
    },
    { field: 'createdBy', headerName: t('auditTrail.fields.createdBy'), width: 150 },
    {
      field: 'createdAt',
      headerName: t('auditTrail.fields.createdAt'),
      width: 200,
      valueGetter: ({ row }) => (row.createdAt ? dateTime.format(new Date(row.createdAt)) : ''),
    },
  ];
  const rows = (query.data ?? []).map((row) => ({ ...row, id: String(row.createdId) }));
  const title = t('auditTrail.title');
  const subject = reference || voucher;

  return (
    <SimpleListPage<Row>
      title={title}
      recordTableName="GeneralJournalEntry"
      actionPane={
        <ActionPaneButton
          label={t('auditTrail.actions.voucherTransactions')}
          disabled={!voucher}
          onClick={() =>
            navigate(
              `${GENERAL_LEDGER_ROUTE_PATHS.VOUCHER_TRANSACTIONS}?voucher=${encodeURIComponent(voucher)}`
            )
          }
        />
      }
      enterpriseConfig={{
        titleIsView: true,
        readOnly: true,
        contextLabel: subject ? `${title} | ${subject}` : title,
      }}
      columns={columns}
      dataSource={{ type: 'controlled', rows, refresh: () => void query.refetch() }}
      loading={query.isFetching}
      error={!voucher ? t('auditTrail.noVoucher') : query.isError ? query.error.message : null}
      onRetry={() => void query.refetch()}
      dataGridProps={{ storageKey: 'general-ledger.audit-trail', selectionMode: 'single' }}
    />
  );
}
