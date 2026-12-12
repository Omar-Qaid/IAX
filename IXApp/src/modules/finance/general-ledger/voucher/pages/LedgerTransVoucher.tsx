import React from 'react';
import { Alert, Box, Button, Stack, Tab, Tabs, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import { ActionPaneButton } from '@shared/components/action-pane/ActionPaneButton';
import { ActionPaneMenu } from '@shared/components/action-pane/ActionPaneMenu';
import { ListInfoValue } from '@patterns/simple-list/ListInfoValue';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../routes/generalLedgerRoutePaths';
import { TAX_ROUTE_PATHS } from '../../../tax/routes/taxRoutePaths';
import { ledgerTransVoucherApi, type LedgerTransVoucherRecord } from '../api/ledgerTransVoucherApi';
import { ReverseVoucherFlyout } from '../components/ReverseVoucherFlyout';
import { LedgerTransGeneralTab, useLedgerTransColumns } from '../components/LedgerTransGeneralTab';
import { useScopedRecordSelection } from '@shared/hooks/useScopedRecordSelection';
import {
  InquiryQueryDialog,
  splitRangeCriteria,
  type InquiryQueryCriteria,
} from '@shared/components/dialogs/InquiryQueryDialog';

type Row = LedgerTransVoucherRecord & { id: string };
type VoucherTab = 'overview' | 'general';

/** One labelled value of the voucher's General tab and its related information. */
function VoucherField({
  label,
  value,
  empty,
}: {
  label: string;
  value?: string | null;
  empty: string;
}): React.ReactElement {
  return (
    <Box>
      <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>{label}</Typography>
      <ListInfoValue value={value} empty={empty} />
    </Box>
  );
}

export function LedgerTransVoucher(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const voucher = searchParams.get('voucher');
  const reference = searchParams.get('reference');
  const { hasPermission } = useAuth();
  const permitted = hasPermission(PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW);
  const { t } = useAppTranslation();
  const [tab, setTab] = React.useState<VoucherTab>('overview');
  const ledgerColumns = useLedgerTransColumns();
  const [notice, setNotice] = React.useState('');
  // Opened from the menu (no voucher), D365 asks for the inquiry criteria before loading.
  const [criteria, setCriteria] = React.useState<InquiryQueryCriteria | null>(null);
  const [queryOpen, setQueryOpen] = React.useState(!voucher);
  const [fromDate, toDate] = splitRangeCriteria(criteria?.transDate);
  const filter = voucher
    ? { voucher }
    : {
        journalNumber: criteria?.journalNumber,
        voucher: criteria?.voucher,
        mainAccount: criteria?.mainAccount,
        fromDate,
        toDate,
      };
  const query = useQuery({
    queryKey: ['ledger-trans-voucher', company, voucher ?? filter],
    queryFn: ({ signal }) => ledgerTransVoucherApi.load(filter, signal),
    enabled: permitted && Boolean(company) && (Boolean(voucher) || criteria !== null),
  });
  const queryRanges = React.useMemo(() => {
    const entry = t('ledgerTransVoucher.query.generalJournalEntry');
    const account = t('ledgerTransVoucher.query.mainAccount');
    return [
      { id: 'journalNumber', table: entry, field: t('ledgerTransVoucher.journalNumber') },
      { id: 'voucher', table: entry, field: t('ledgerTransVoucher.voucher') },
      { id: 'transDate', table: entry, field: t('ledgerTransVoucher.date') },
      { id: 'mainAccount', table: account, field: account },
    ];
  }, [t]);
  const [selected, setSelected] = useScopedRecordSelection(
    JSON.stringify([company, voucher]),
    query.data ?? [],
    (row) => String(row.recId)
  );
  if (!permitted) return <Alert severity="warning">{t('partyBalance.accessDenied')}</Alert>;

  const columns: ColumnDef<Row>[] = [
    { ...ledgerColumns.journalNumber, width: 194 },
    { ...ledgerColumns.voucher, width: 237 },
    { ...ledgerColumns.transDate, width: 150 },
    { ...ledgerColumns.yearClosed, width: 97 },
    { ...ledgerColumns.ledgerAccount, width: 354 },
    { ...ledgerColumns.accountName, width: 304 },
    { ...ledgerColumns.description, width: 260 },
    { ...ledgerColumns.currencyCode, width: 100 },
    { ...ledgerColumns.amountCur, width: 185 },
    { ...ledgerColumns.amountMst, width: 185 },
    ledgerColumns.postingType,
    ledgerColumns.postingLayer,
  ];

  const unavailable = (id: string) => (
    <ActionPaneButton
      key={id}
      label={t(`ledgerTransVoucher.actions.${id}`)}
      disabled
      tooltip={t('common.notAvailableYet')}
    />
  );
  const menu = (id: string, items: string[]) => (
    <ActionPaneMenu
      key={id}
      label={t(`ledgerTransVoucher.actions.${id}`)}
      actions={items.map((item) => ({
        id: item,
        label: t(`ledgerTransVoucher.actions.${item}`),
        disabled: true,
      }))}
    />
  );
  const actionPane = (
    <>
      {unavailable('viewSubledgerJournal')}
      <ActionPaneButton
        label={t('ledgerTransVoucher.actions.transactionOrigin')}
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
        label={t('ledgerTransVoucher.actions.transactions')}
        disabled={!selected?.mainAccountId}
        onClick={() =>
          navigate(GENERAL_LEDGER_ROUTE_PATHS.ledgerTransAccount(selected?.mainAccountId ?? ''))
        }
      />
      <ActionPaneButton
        label={t('ledgerTransVoucher.actions.auditTrail')}
        disabled={!selected}
        onClick={() =>
          navigate(
            GENERAL_LEDGER_ROUTE_PATHS.auditTrail(
              selected?.voucher ?? '',
              selected?.transDate,
              reference
            )
          )
        }
      />
      {menu('editVoucher', ['editZakatTransactions', 'editDimensions'])}
      <ActionPaneButton
        label={t('ledgerTransVoucher.actions.postedSalesTax')}
        disabled={!selected}
        onClick={() =>
          navigate(
            TAX_ROUTE_PATHS.postedSalesTax(selected?.voucher ?? '', selected?.transDate, reference)
          )
        }
      />
      <ActionPaneButton
        label={t('ledgerTransVoucher.actions.originalDocument')}
        disabled={!selected}
        onClick={() =>
          navigate(GENERAL_LEDGER_ROUTE_PATHS.originalDocument(selected?.voucher ?? ''))
        }
      />
      <ActionPaneButton
        label={t('ledgerTransVoucher.actions.accountingSourceExplorer')}
        disabled={!selected}
        onClick={() =>
          navigate(
            GENERAL_LEDGER_ROUTE_PATHS.accountingSourceExplorer(
              { voucher: selected?.voucher },
              reference
            )
          )
        }
      />
      <ReverseVoucherFlyout
        key={`${company}:${selected?.voucher}:${selected?.transDate}`}
        voucher={selected}
        canReverse={hasPermission(PERMISSIONS.LEDGER_JOURNAL_EDIT)}
        onReversed={(journalNum) => setNotice(journalNum)}
      />
      <ActionPaneButton
        label={t('ledgerTransVoucher.actions.reversedTracing')}
        disabled={!selected}
        onClick={() =>
          navigate(
            GENERAL_LEDGER_ROUTE_PATHS.reversedTracing(selected?.voucher ?? '', selected?.transDate)
          )
        }
      />
      {unavailable('relatedVouchers')}
      {unavailable('allRelatedVouchers')}
      {unavailable('viewReversalFailures')}
    </>
  );

  const empty = t('ledgerTransVoucher.noRecordSelected');
  const rows = (query.data ?? []).map((row) => ({ ...row, id: String(row.recId) }));
  // "Voucher transactions | INV-26-00006334 : C-0000002": the record the voucher came from,
  // falling back to the voucher itself when the caller names no record.
  const subject = reference || voucher;
  const contextLabel = subject
    ? `${t('ledgerTransVoucher.title')} | ${subject}`
    : t('ledgerTransVoucher.title');

  return (
    <SimpleListPage<Row>
      title={t('ledgerTransVoucher.title')}
      recordTableName="GeneralJournalAccountEntry"
      actionPane={actionPane}
      enterpriseConfig={{
        titleIsView: true,
        readOnly: true,
        contextLabel,
        getAuditRecordId: (row) => row.recId,
        relatedInformation: {
          sections: (row) => [
            {
              id: 'voucher',
              label: t('ledgerTransVoucher.title'),
              content: (
                <Stack sx={{ gap: 0.5 }}>
                  <VoucherField
                    label={t('ledgerTransVoucher.journalNumber')}
                    value={row?.journalNumber}
                    empty={empty}
                  />
                  <VoucherField
                    label={t('ledgerTransVoucher.voucher')}
                    value={row?.voucher}
                    empty={empty}
                  />
                  <VoucherField
                    label={t('ledgerTransVoucher.ledgerAccount')}
                    value={row?.ledgerAccount}
                    empty={empty}
                  />
                </Stack>
              ),
            },
          ],
        },
      }}
      columns={columns}
      dataSource={{
        type: 'controlled',
        rows,
        refresh: () => void query.refetch(),
      }}
      loading={query.isFetching}
      error={query.isError ? query.error.message : null}
      onRetry={() => void query.refetch()}
      dataGridProps={{
        hideToolbar: true,
        showCellBorders: false,
        showColumnBorders: false,
        storageKey: 'general-ledger.ledger-trans-voucher',
        selectionMode: 'single',
        selectedIds: selected ? [String(selected.recId)] : [],
        onSelectionChange: (ids) =>
          setSelected(rows.find((row) => row.id === String(ids[0])) ?? null),
      }}
      filterBar={
        <Box sx={{ mx: { xs: 1, sm: 2.5 }, mt: 4 }}>
          {notice && (
            <Alert severity="success" onClose={() => setNotice('')} sx={{ mb: 1 }}>
              {t('ledgerTransVoucher.reverse.done', {
                defaultValue: 'The voucher was reversed by journal {{journal}}.',
                journal: notice,
              })}
            </Alert>
          )}
          <Tabs value={tab} onChange={(_, value: VoucherTab) => setTab(value)}>
            <Tab value="overview" label={t('ledgerTransVoucher.overview')} />
            <Tab value="general" label={t('ledgerTransVoucher.general')} />
          </Tabs>
          <Stack direction="row" sx={{ gap: 1.5, mt: 0.5 }}>
            {['editZakatTransactions', 'view'].map((command) => (
              // A disabled button fires no pointer events, so the hover text lives on the wrapper.
              <Box
                key={command}
                component="span"
                sx={{ display: 'inline-flex' }}
                title={t('common.notAvailableYet')}
              >
                <Button size="small" disabled sx={{ textTransform: 'none', minWidth: 0, px: 0.5 }}>
                  {t(`ledgerTransVoucher.actions.${command}`)}
                </Button>
              </Box>
            ))}
          </Stack>
        </Box>
      }
      detailContent={tab === 'general' ? (row) => <LedgerTransGeneralTab row={row} /> : undefined}
      dialogs={
        <InquiryQueryDialog
          open={queryOpen}
          ranges={queryRanges}
          initialCriteria={criteria ?? undefined}
          onApply={(next) => {
            setCriteria(next);
            setQueryOpen(false);
          }}
          onCancel={() => (criteria === null ? navigate(-1) : setQueryOpen(false))}
        />
      }
    />
  );
}
