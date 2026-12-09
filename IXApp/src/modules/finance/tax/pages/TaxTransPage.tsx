import React from 'react';
import CheckIcon from '@mui/icons-material/Check';
import { Alert, Box, Stack, Tab, Tabs, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import { ListInfoValue } from '@patterns/simple-list/ListInfoValue';
import { ActionPaneButton } from '@shared/components/action-pane/ActionPaneButton';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../general-ledger/routes/generalLedgerRoutePaths';
import { taxTransApi, type TaxTransRecord } from '../api/taxTransApi';

type Row = TaxTransRecord & { id: string };
type TaxTransTab = 'overview' | 'general' | 'amount' | 'history';

function TaxField({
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
  const yesNo = (value: boolean) => (value ? t('common.yes') : t('common.no'));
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

  const tabFields: Record<Exclude<TaxTransTab, 'overview'>, [string, (row: Row) => string][]> = {
    general: [
      ['voucher', (row) => row.voucher],
      ['date', (row) => row.transDate.slice(0, 10)],
      ['source', (row) => source(row.source)],
      ['taxCode', (row) => row.taxCode],
      ['taxGroup', (row) => row.taxGroup],
      ['taxItemGroup', (row) => row.taxItemGroup],
      ['taxDirection', (row) => direction(row.taxDirection)],
      ['exemptTax', (row) => yesNo(row.exemptTax)],
      ['exemptCode', (row) => row.exemptCode],
      ['reverseCharge', (row) => yesNo(row.reverseCharge)],
      ['taxPeriod', (row) => row.taxPeriod],
      ['journalNum', (row) => row.journalNum],
    ],
    amount: [
      ['currencyCode', (row) => row.currencyCode],
      ['amountOrigin', (row) => money(row.amountOriginCur)],
      ['calculatedTaxAmount', (row) => money(row.calculatedTaxAmountCur)],
      ['actualTaxAmount', (row) => money(row.actualTaxAmountCur)],
      ['taxBaseAmountCur', (row) => money(row.taxBaseAmountCur)],
      ['taxAmountCur', (row) => money(row.taxAmountCur)],
      ['taxBaseAmount', (row) => money(row.taxBaseAmount)],
      ['taxAmount', (row) => money(row.taxAmount)],
      ['taxBaseAmountRep', (row) => money(row.taxBaseAmountRep)],
      ['taxAmountRep', (row) => money(row.taxAmountRep)],
      ['taxBaseQty', (row) => money(row.taxBaseQty)],
      ['taxInCostPrice', (row) => money(row.taxInCostPrice)],
    ],
    history: [
      ['createdBy', (row) => row.createdBy],
      ['taxAutoGenerated', (row) => yesNo(row.taxAutoGenerated)],
      ['settlementOffset', (row) => yesNo(row.origTaxTransRecId !== 0)],
      ['taxPeriod', (row) => row.taxPeriod],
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
          : (row) => (
              <Stack sx={{ gap: 0.75, p: 2 }}>
                {tabFields[tab].map(([key, value]) => (
                  <TaxField
                    key={key}
                    label={tr(`postedSalesTax.fields.${key}`)}
                    value={row ? value(row) : ''}
                    empty={empty}
                  />
                ))}
              </Stack>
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
