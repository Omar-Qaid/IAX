import React from 'react';
import { Alert, Box, Tab, Tabs } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import { ActionPaneButton } from '@shared/components/action-pane/ActionPaneButton';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { TAX_ROUTE_PATHS } from '../../../tax/routes/taxRoutePaths';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../routes/generalLedgerRoutePaths';
import { LedgerTransGeneralTab, useLedgerTransColumns } from '../components/LedgerTransGeneralTab';
import { ReverseVoucherFlyout } from '../components/ReverseVoucherFlyout';
import { ledgerTransVoucherApi, type LedgerTransVoucherRecord } from '../api/ledgerTransVoucherApi';
import { useScopedRecordSelection } from '@shared/hooks/useScopedRecordSelection';

type Row = LedgerTransVoucherRecord & { id: string };
type AccountTab = 'overview' | 'general';

/**
 * D365 LedgerTransAccount ("Transactions for <main account>"): the posted general ledger lines of
 * one main account, opened from the chart of accounts. Read only.
 */
export function LedgerTransAccount(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const mainAccount = searchParams.get('mainAccount');
  const fromDate = searchParams.get('fromDate');
  const toDate = searchParams.get('toDate');
  const { hasPermission } = useAuth();
  const permitted = hasPermission(PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW);
  const { t } = useAppTranslation();
  const [tab, setTab] = React.useState<AccountTab>('overview');
  const [notice, setNotice] = React.useState('');
  const ledgerColumns = useLedgerTransColumns();
  const query = useQuery({
    queryKey: ['ledger-trans-account', company, mainAccount, fromDate, toDate],
    queryFn: ({ signal }) => ledgerTransVoucherApi.load({ mainAccount, fromDate, toDate }, signal),
    enabled: permitted && Boolean(company) && Boolean(mainAccount),
  });
  const [selected, setSelected] = useScopedRecordSelection(
    JSON.stringify([company, mainAccount, fromDate, toDate]),
    query.data ?? [],
    (row) => String(row.recId)
  );
  if (!permitted) return <Alert severity="warning">{t('partyBalance.accessDenied')}</Alert>;

  // D365 column order: journal, voucher, date, year closed, period type, account, amounts.
  const columns: ColumnDef<Row>[] = [
    ledgerColumns.journalNumber,
    ledgerColumns.voucher,
    ledgerColumns.transDate,
    ledgerColumns.yearClosed,
    ledgerColumns.periodType,
    ledgerColumns.ledgerAccount,
    ledgerColumns.accountName,
    ledgerColumns.description,
    ledgerColumns.currencyCode,
    ledgerColumns.amountCur,
    ledgerColumns.amountMst,
    ledgerColumns.amountReporting,
    ledgerColumns.postingType,
  ];

  const action = (id: string) => t(`ledgerTransVoucher.actions.${id}`);
  const unavailable = (id: string) => (
    <ActionPaneButton key={id} label={action(id)} disabled tooltip={t('common.notAvailableYet')} />
  );
  const actionPane = (
    <>
      <ActionPaneButton
        label={action('voucher')}
        disabled={!selected}
        onClick={() =>
          navigate(
            `${GENERAL_LEDGER_ROUTE_PATHS.VOUCHER_TRANSACTIONS}?voucher=${encodeURIComponent(selected?.voucher ?? '')}`
          )
        }
      />
      {unavailable('viewSubledgerJournal')}
      <ActionPaneButton
        label={action('transactionOrigin')}
        disabled={!selected}
        onClick={() =>
          navigate(
            GENERAL_LEDGER_ROUTE_PATHS.transactionOrigin(
              selected?.voucher ?? '',
              selected?.transDate
            )
          )
        }
      />
      <ActionPaneButton
        label={action('auditTrail')}
        disabled={!selected}
        onClick={() =>
          navigate(
            GENERAL_LEDGER_ROUTE_PATHS.auditTrail(selected?.voucher ?? '', selected?.transDate)
          )
        }
      />
      <ActionPaneButton
        label={action('postedSalesTax')}
        disabled={!selected}
        onClick={() =>
          navigate(TAX_ROUTE_PATHS.postedSalesTax(selected?.voucher ?? '', selected?.transDate))
        }
      />
      <ActionPaneButton
        label={action('originalDocument')}
        disabled={!selected}
        onClick={() =>
          navigate(GENERAL_LEDGER_ROUTE_PATHS.originalDocument(selected?.voucher ?? ''))
        }
      />
      <ReverseVoucherFlyout
        key={`${company}:${selected?.voucher}:${selected?.transDate}`}
        voucher={selected}
        canReverse={hasPermission(PERMISSIONS.LEDGER_JOURNAL_EDIT)}
        onReversed={(journalNum) => setNotice(journalNum)}
        triggerLabel={action('reverseTransaction')}
      />
      <ActionPaneButton
        label={action('reversedTracing')}
        disabled={!selected}
        onClick={() =>
          navigate(
            GENERAL_LEDGER_ROUTE_PATHS.reversedTracing(selected?.voucher ?? '', selected?.transDate)
          )
        }
      />
    </>
  );

  const rows = (query.data ?? []).map((row) => ({ ...row, id: String(row.recId) }));
  const title = t('ledgerTransAccount.title', { account: mainAccount ?? '' });

  return (
    <SimpleListPage<Row>
      title={title}
      recordTableName="GeneralJournalAccountEntry"
      actionPane={actionPane}
      enterpriseConfig={{
        titleIsView: true,
        readOnly: true,
        contextLabel: title,
        getAuditRecordId: (row) => row.recId,
      }}
      columns={columns}
      dataSource={{ type: 'controlled', rows, refresh: () => void query.refetch() }}
      loading={query.isFetching}
      error={
        !mainAccount
          ? t('ledgerTransAccount.noAccount')
          : query.isError
            ? query.error.message
            : null
      }
      onRetry={() => void query.refetch()}
      dataGridProps={{
        hideToolbar: true,
        showCellBorders: false,
        showColumnBorders: false,
        storageKey: 'general-ledger.ledger-trans-account',
        selectionMode: 'single',
        selectedIds: selected ? [String(selected.recId)] : [],
        onSelectionChange: (ids) =>
          setSelected(rows.find((row) => row.id === String(ids[0])) ?? null),
      }}
      filterBar={
        <Box sx={{ mx: { xs: 1, sm: 2.5 }, mt: 4 }}>
          {notice && (
            <Alert severity="success" onClose={() => setNotice('')} sx={{ mb: 1 }}>
              {t('ledgerTransVoucher.reverse.done', { journal: notice })}
            </Alert>
          )}
          <Tabs value={tab} onChange={(_, value: AccountTab) => setTab(value)}>
            <Tab value="overview" label={t('ledgerTransVoucher.overview')} />
            <Tab value="general" label={t('ledgerTransVoucher.general')} />
          </Tabs>
        </Box>
      }
      detailContent={
        tab === 'general' ? (row) => <LedgerTransGeneralTab row={row} /> : undefined
      }
    />
  );
}
