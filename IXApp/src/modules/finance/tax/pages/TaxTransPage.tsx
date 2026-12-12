import React from 'react';
import CheckIcon from '@mui/icons-material/Check';
import { Alert, Box, Tab, Tabs, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import { ActionPaneButton } from '@shared/components/action-pane/ActionPaneButton';
import type { ColumnDef } from '@shared/components/data-grid/types';
import {
  ReadOnlyFieldGroups,
  type ReadOnlyFieldColumn,
} from '@shared/components/fields/ReadOnlyFieldGroups';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../general-ledger/routes/generalLedgerRoutePaths';
import { taxTransApi, type TaxTransRecord } from '../api/taxTransApi';

type Row = TaxTransRecord & { id: string };
type TaxTransTab = 'overview' | 'general' | 'amount' | 'history';

/**
 * D365 Posted sales tax (TaxTrans): the sales tax transactions one voucher posted, opened from
 * Voucher transactions or an invoice journal. Read only.
 */
export function TaxTransPage(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const voucher = searchParams.get('voucher');
  const transDate = searchParams.get('transDate');
  const reference = searchParams.get('reference');
  const { hasPermission } = useAuth();
  const permitted = hasPermission(PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW);
  const { t, isRtl } = useAppTranslation();
  const tr = t as (key: string, fallback?: string) => string;
  const [tab, setTab] = React.useState<TaxTransTab>('overview');
  const [selected, setSelected] = React.useState<Row | null>(null);
  const query = useQuery({
    queryKey: ['tax-trans', company, voucher, transDate],
    queryFn: ({ signal }) => taxTransApi.load({ voucher, transDate }, signal),
    enabled: permitted && Boolean(company) && Boolean(voucher),
  });
  if (!permitted) return <Alert severity="warning">{t('partyBalance.accessDenied')}</Alert>;

  const number = new Intl.NumberFormat(isRtl ? 'ar-SA' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const money = (value: number) => number.format(value);
  const source = (value: string) => tr(`postedSalesTax.sources.${value}`, value);
  const direction = (value: string) => tr(`postedSalesTax.directions.${value}`, value);
  const check = (value: boolean) => (value ? <CheckIcon sx={{ fontSize: 16 }} /> : null);

  const columns: ColumnDef<Row>[] = [
    { field: 'voucher', headerName: t('postedSalesTax.fields.voucher'), width: 180 },
    {
      field: 'transDate',
      headerName: t('postedSalesTax.fields.date'),
      width: 140,
      valueGetter: ({ row }) => row.transDate.slice(0, 10),
    },
    {
      field: 'source',
      headerName: t('postedSalesTax.fields.source'),
      width: 190,
      valueGetter: ({ row }) => source(row.source),
    },
    {
      preview: { entity: 'taxCode' },
      field: 'taxCode',
      headerName: t('postedSalesTax.fields.taxCode'),
      width: 140,
    },
    {
      field: 'taxDirection',
      headerName: t('postedSalesTax.fields.taxDirection'),
      width: 190,
      valueGetter: ({ row }) => direction(row.taxDirection),
    },
    { field: 'currencyCode', headerName: t('postedSalesTax.fields.currencyCode'), width: 100 },
    {
      field: 'amountOriginCur',
      headerName: t('postedSalesTax.fields.amountOrigin'),
      width: 120,
      align: 'right',
      renderCell: ({ row }) => money(row.amountOriginCur),
    },
    {
      field: 'calculatedTaxAmountCur',
      headerName: t('postedSalesTax.fields.calculatedTaxAmount'),
      width: 170,
      align: 'right',
      renderCell: ({ row }) => money(row.calculatedTaxAmountCur),
    },
    {
      field: 'actualTaxAmountCur',
      headerName: t('postedSalesTax.fields.actualTaxAmount'),
      width: 170,
      align: 'right',
      renderCell: ({ row }) => money(row.actualTaxAmountCur),
    },
    {
      field: 'reverseCharge',
      headerName: t('postedSalesTax.fields.reverseCharge'),
      width: 120,
      align: 'center',
      renderCell: ({ row }) => check(row.reverseCharge),
    },
  ];

  const field = (key: string) => tr(`postedSalesTax.fields.${key}`);
  const group = (key: string) => tr(`postedSalesTax.groups.${key}`);
  const notStored = t('common.notAvailableYet');
  // D365 TaxTrans tabs: field groups of the selected transaction. Values this ERP does not store
  // for a posted sales tax line (lot, origin, version, rate, print settings) show empty.
  const tabColumns: Record<Exclude<TaxTransTab, 'overview'>, (row: Row) => ReadOnlyFieldColumn[]> = {
    general: (row) => [
      [
        {
          fields: [
            { label: field('voucher'), value: row.voucher, kind: 'lookup' },
            { label: field('date'), value: row.transDate.slice(0, 10) },
          ],
        },
      ],
      [
        {
          fields: [
            { label: field('source'), value: source(row.source) },
            { label: field('lotId'), unavailableHint: notStored },
          ],
        },
      ],
      [
        {
          fields: [
            { label: field('journalNum'), value: row.journalNum },
            { label: field('taxCode'), value: row.taxCode, kind: 'lookup' },
          ],
        },
      ],
      [
        {
          fields: [
            { label: field('origin'), unavailableHint: notStored },
            { label: field('taxDirection'), value: direction(row.taxDirection) },
          ],
        },
      ],
      [
        {
          fields: [
            { label: field('exemptTax'), value: row.exemptTax, kind: 'toggle' },
            { label: field('taxAutoGenerated'), value: row.taxAutoGenerated, kind: 'toggle' },
            { label: field('reverseCharge'), value: row.reverseCharge, kind: 'toggle' },
          ],
        },
      ],
      [
        {
          fields: [
            { label: field('taxPeriod'), value: row.taxPeriod, kind: 'lookup' },
            { label: field('version'), unavailableHint: notStored },
          ],
        },
      ],
      [
        { fields: [{ label: field('reportingDate'), unavailableHint: notStored }] },
        {
          title: group('salesTaxGroups'),
          fields: [
            { label: field('taxGroup'), value: row.taxGroup, kind: 'lookup' },
            { label: field('taxItemGroup'), value: row.taxItemGroup, kind: 'lookup' },
          ],
        },
      ],
      [
        {
          title: group('invoicing'),
          fields: [
            { label: field('exemptCode'), value: row.exemptCode },
            { label: field('printCode'), unavailableHint: notStored },
          ],
        },
      ],
      [
        {
          fields: [
            { label: field('value'), unavailableHint: notStored },
            { label: field('nonDeductiblePercent'), unavailableHint: notStored },
            { label: field('print'), unavailableHint: notStored },
          ],
        },
      ],
    ],
    amount: (row) => [
      [
        {
          title: group('accountingCurrency'),
          fields: [{ label: field('taxBaseQty'), value: money(row.taxBaseQty), kind: 'number' }],
        },
      ],
      [
        {
          fields: [
            { label: field('origin'), value: money(row.taxBaseAmount), kind: 'number' },
          ],
        },
      ],
      [
        {
          fields: [
            { label: field('actualTaxAmount'), value: money(row.taxAmount), kind: 'number' },
            {
              label: field('actualNonDeductibleTax'),
              value: money(row.taxInCostPrice),
              kind: 'number',
            },
          ],
        },
      ],
      [
        {
          title: group('salesTaxCurrency'),
          fields: [
            { label: field('amountOrigin'), value: money(row.taxBaseAmountCur), kind: 'number' },
            { label: field('actualTaxAmount'), value: money(row.taxAmountCur), kind: 'number' },
          ],
        },
      ],
      [
        {
          title: group('transactionCurrency'),
          fields: [
            { label: field('currency'), value: row.currencyCode, kind: 'lookup' },
            { label: field('amountOrigin'), value: money(row.amountOriginCur), kind: 'number' },
            {
              label: field('calculatedTaxAmount'),
              value: money(row.calculatedTaxAmountCur),
              kind: 'number',
            },
          ],
        },
      ],
      [
        {
          fields: [
            {
              label: field('actualTaxAmount'),
              value: money(row.actualTaxAmountCur),
              kind: 'number',
            },
            { label: field('actualNonDeductibleTax'), unavailableHint: notStored },
          ],
        },
      ],
      [
        {
          title: group('reportingCurrency'),
          fields: [
            { label: field('amountOrigin'), value: money(row.taxBaseAmountRep), kind: 'number' },
            { label: field('actualTaxAmount'), value: money(row.taxAmountRep), kind: 'number' },
          ],
        },
      ],
    ],
    history: () => [
      [
        {
          title: group('reversed'),
          fields: [
            { label: field('reversed'), unavailableHint: notStored, kind: 'toggle' },
            { label: field('traceNumber'), unavailableHint: notStored },
          ],
        },
      ],
    ],
  };

  const rows = (query.data ?? []).map((row) => ({ ...row, id: String(row.recId) }));
  const totalActual = rows.reduce((sum, row) => sum + row.actualTaxAmountCur, 0);
  const empty = t('ledgerTransVoucher.noRecordSelected');
  const subject = reference || voucher;
  const title = t('postedSalesTax.title');
  const contextLabel = subject ? `${title} | ${subject}` : title;

  const actionPane = (
    <>
      <ActionPaneButton
        label={t('postedSalesTax.actions.viewAccounting')}
        disabled={!selected}
        onClick={() =>
          navigate(
            `${GENERAL_LEDGER_ROUTE_PATHS.VOUCHER_TRANSACTIONS}?voucher=${encodeURIComponent(selected?.voucher ?? '')}`
          )
        }
      />
      <ActionPaneButton
        label={t('postedSalesTax.actions.cashFlowForecasts')}
        disabled
        tooltip={t('common.notAvailableYet')}
      />
    </>
  );

  return (
    <SimpleListPage<Row>
      title={title}
      recordTableName="TaxTrans"
      actionPane={actionPane}
      enterpriseConfig={{
        readOnly: true,
        contextLabel,
        getAuditRecordId: (row) => row.recId,
      }}
      columns={columns}
      dataSource={{ type: 'controlled', rows, refresh: () => void query.refetch() }}
      loading={query.isFetching}
      error={!voucher ? t('postedSalesTax.noVoucher') : query.isError ? query.error.message : null}
      onRetry={() => void query.refetch()}
      dataGridProps={{
        storageKey: 'tax.posted-sales-tax',
        selectionMode: 'single',
        selectedIds: selected ? [selected.id] : [],
        onSelectionChange: (ids) =>
          setSelected(rows.find((row) => row.id === String(ids[0])) ?? null),
      }}
      filterBar={
        <Box sx={{ mx: { xs: 1, sm: 2.5 } }}>
          <Tabs value={tab} onChange={(_, value: TaxTransTab) => setTab(value)}>
            {(['overview', 'general', 'amount', 'history'] as const).map((value) => (
              <Tab key={value} value={value} label={t(`postedSalesTax.tabs.${value}`)} />
            ))}
          </Tabs>
        </Box>
      }
      detailContent={
        tab === 'overview'
          ? undefined
          : (row) =>
              row ? (
                <ReadOnlyFieldGroups
                  columns={tabColumns[tab](row)}
                  yesLabel={t('common.yes')}
                  noLabel={t('common.no')}
                  columnWidth={150}
                />
              ) : (
                <Typography sx={{ p: 2, fontSize: '0.8rem', color: 'text.secondary' }}>
                  {empty}
                </Typography>
              )
      }
      belowGridContent={
        <Box sx={{ py: 1 }}>
          <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
            {t('postedSalesTax.totalActualTaxAmount')}
          </Typography>
          <Box
            sx={{
              display: 'inline-block',
              minWidth: 96,
              px: 1,
              py: 0.25,
              border: 1,
              borderColor: 'divider',
              borderRadius: 0.5,
              bgcolor: 'action.hover',
              textAlign: 'right',
            }}
          >
            {money(totalActual)}
          </Box>
        </Box>
      }
    />
  );
}
