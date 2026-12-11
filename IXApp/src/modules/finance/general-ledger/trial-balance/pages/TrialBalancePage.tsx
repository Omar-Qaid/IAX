import React, { useMemo, useState } from 'react';
import { errorMessageOrNull } from '@core/errors/errorMessage';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { SimpleListPage, type EnterpriseListConfig } from '@patterns/simple-list/SimpleListPage';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../routes/generalLedgerRoutePaths';
import { POSTING_LAYERS, trialBalanceApi, type TrialBalanceLine } from '../api/trialBalanceApi';
import { FastTab } from '@shared/components/fast-tabs/FastTab';

const sectionSx = {
  bgcolor: 'transparent',
  border: 0,
  boxShadow: 'none',
  '&:before': { display: 'none' },
  '&& .MuiAccordionSummary-root': {
    minHeight: 24,
    px: 0,
    bgcolor: 'transparent',
    border: 0,
    flexDirection: 'row-reverse',
  },
  '&& .MuiAccordionSummary-content': { my: 0 },
  '&& .MuiAccordionSummary-expandIconWrapper': { border: 0, width: 16, height: 16, mr: 0.5 },
  '&& .page-section-title': { fontSize: 10, fontWeight: 400 },
  '& .MuiAccordionDetails-root': { pt: 0, pb: 0, paddingInlineStart: 2, paddingInlineEnd: 0 },
};

type Row = TrialBalanceLine & { id: string; opening: number; closing: number };
type DateInterval = '' | 'month' | 'quarter' | 'year' | 'previousYear';

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** D365 date intervals resolved against today. */
function intervalRange(interval: DateInterval): { fromDate: string; toDate: string } | null {
  const today = new Date();
  const y = today.getFullYear();
  const m = today.getMonth();
  switch (interval) {
    case 'month':
      return { fromDate: iso(new Date(y, m, 1)), toDate: iso(new Date(y, m + 1, 0)) };
    case 'quarter': {
      const q = Math.floor(m / 3) * 3;
      return { fromDate: iso(new Date(y, q, 1)), toDate: iso(new Date(y, q + 3, 0)) };
    }
    case 'year':
      return { fromDate: iso(new Date(y, 0, 1)), toDate: iso(new Date(y, 11, 31)) };
    case 'previousYear':
      return { fromDate: iso(new Date(y - 1, 0, 1)), toDate: iso(new Date(y - 1, 11, 31)) };
    default:
      return null;
  }
}

const amount = (value: number) =>
  value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * D365 General ledger > Inquiries and reports > Trial balance (LedgerTrialBalanceListPage).
 * Balances per main account for the date range: the opening balance before the from date (and
 * the year-end opening entry on it), the period's debits and credits, and the closing balance.
 * The basic ledger summarizes by the Main account set on the Current posting layer.
 */
export function TrialBalancePage(): React.ReactElement {
  const { t } = useAppTranslation();
  const navigate = useNavigate();
  const company = useCompanyStore((state) => state.currentCompany);
  const year = intervalRange('year')!;
  const [draft, setDraft] = useState({ ...year, interval: '' as DateInterval, postingLayer: 0 });
  const [params, setParams] = useState<typeof draft | null>(null);

  const query = useQuery({
    queryKey: ['general-ledger', 'trial-balance', company, params],
    queryFn: ({ signal }) =>
      trialBalanceApi.calculate(
        { fromDate: params!.fromDate, toDate: params!.toDate, postingLayer: params!.postingLayer },
        signal
      ),
    enabled: Boolean(params && company),
  });

  const rows = useMemo<Row[]>(
    () =>
      (query.data?.lines ?? []).map((x) => {
        const opening = x.openingDebit - x.openingCredit;
        return { ...x, id: x.mainAccountId, opening, closing: x.debitBalance - x.creditBalance };
      }),
    [query.data]
  );

  const columns = useMemo<ColumnDef<Row>[]>(
    () => [
      {
        preview: { entity: 'mainAccount' },
        field: 'mainAccountId',
        headerName: t('trialBalance.mainAccount', 'MainAccount'),
        width: 150,
      },
      { field: 'name', headerName: t('trialBalance.name', 'Name'), width: 260 },
      {
        field: 'opening',
        headerName: t('trialBalance.opening', 'Opening balance'),
        width: 140,
        type: 'number',
        align: 'right',
        renderCell: ({ row }) => amount(row.opening),
      },
      {
        field: 'debit',
        headerName: t('trialBalance.debit', 'Debit'),
        width: 130,
        type: 'number',
        align: 'right',
        renderCell: ({ row }) => amount(row.debit),
      },
      {
        field: 'credit',
        headerName: t('trialBalance.credit', 'Credit'),
        width: 130,
        type: 'number',
        align: 'right',
        renderCell: ({ row }) => amount(row.credit),
      },
      {
        field: 'closing',
        headerName: t('trialBalance.closing', 'Closing balance'),
        width: 140,
        type: 'number',
        align: 'right',
        renderCell: ({ row }) => amount(row.closing),
      },
    ],
    [t]
  );

  const toAccount = (path: string, row: Row | null, range?: { fromDate: string; toDate: string }) =>
    row &&
    navigate(
      `${path}?mainAccount=${encodeURIComponent(row.mainAccountId)}${
        range ? `&fromDate=${range.fromDate}&toDate=${range.toDate}` : ''
      }`
    );
  // D365 commands outside the basic ledger (budget, cash flow, snapshots): shown, not available.
  const unavailable = (id: string, label: string) => ({
    id,
    label: t(`trialBalance.commands.${id}`, label),
    disabled: true,
  });

  const config: EnterpriseListConfig<Row> = {
    titleIsView: true,
    readOnly: true,
    contextLabel: t('trialBalance.title', 'Trial balance'),
    searchMode: 'quick',
    getCommands: (row) => [
      {
        id: 'source-explorer',
        label: t('trialBalance.commands.sourceExplorer', 'Accounting source explorer'),
        requiresSelection: true,
        disabled: !row,
        onClick: () => toAccount(GENERAL_LEDGER_ROUTE_PATHS.ACCOUNTING_SOURCE_EXPLORER, row),
      },
      {
        id: 'all-transactions',
        label: t('trialBalance.commands.allTransactions', 'All transactions'),
        requiresSelection: true,
        disabled: !row,
        onClick: () => toAccount(GENERAL_LEDGER_ROUTE_PATHS.LEDGER_TRANS_ACCOUNT, row),
      },
      unavailable('fiscalYearTransactions', 'Fiscal year transactions'),
      unavailable('byCurrency', 'By currency'),
      {
        id: 'period',
        label: t('trialBalance.commands.period', 'Period'),
        requiresSelection: true,
        disabled: !row || !params,
        // The account's transactions in the calculated date range.
        onClick: () =>
          params && toAccount(GENERAL_LEDGER_ROUTE_PATHS.LEDGER_TRANS_ACCOUNT, row, params),
      },
      unavailable('cashFlowForecasts', 'Cash flow forecasts'),
      unavailable('snapshots', 'Trial balance snapshots'),
    ],
  };

  const pick = (interval: DateInterval) =>
    setDraft({ ...draft, interval, ...(intervalRange(interval) ?? {}) });
  const totals = query.data;

  return (
    <SimpleListPage
      title={t('trialBalance.title', 'Trial balance')}
      enterpriseConfig={config}
      dataSource={{
        type: 'controlled',
        rows,
        loading: query.isFetching,
        error: errorMessageOrNull(query.error),
        refresh: () => {
          if (params && company) void query.refetch();
        },
      }}
      columns={columns}
      dataGridProps={{
        storageKey: 'general-ledger.trial-balance',
        showCellBorders: false,
        showColumnBorders: false,
        hideFooter: true,
        hideSidebar: true,
      }}
      filterBar={
        <Box
          sx={{
            mx: { xs: 1, sm: 2.5 },
            mb: 1.5,
            '& .MuiInputBase-root': { height: 25, minHeight: 25 },
          }}
        >
          <FastTab
            title={t('trialBalance.parameters', 'Parameters')}
            appearance="enterprise"
            sx={sectionSx}
          >
            <Typography variant="caption" sx={{ fontWeight: 700, textTransform: 'uppercase' }}>
              {t('trialBalance.dateRange', 'Date range')}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 0.5, mb: 1.5, flexWrap: 'wrap' }}>
              <TextField
                size="small"
                type="date"
                sx={{ width: 136 }}
                label={t('trialBalance.fromDate', 'From date')}
                value={draft.fromDate}
                onChange={(e) => setDraft({ ...draft, fromDate: e.target.value, interval: '' })}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                size="small"
                type="date"
                sx={{ width: 136 }}
                label={t('trialBalance.toDate', 'To date')}
                value={draft.toDate}
                onChange={(e) => setDraft({ ...draft, toDate: e.target.value, interval: '' })}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                select
                size="small"
                sx={{ width: 136 }}
                label={t('trialBalance.interval', 'Date interval')}
                value={draft.interval}
                onChange={(e) => pick(e.target.value as DateInterval)}
              >
                <MenuItem value="">&nbsp;</MenuItem>
                <MenuItem value="month">
                  {t('trialBalance.intervals.month', 'Current month')}
                </MenuItem>
                <MenuItem value="quarter">
                  {t('trialBalance.intervals.quarter', 'Current quarter')}
                </MenuItem>
                <MenuItem value="year">{t('trialBalance.intervals.year', 'Current year')}</MenuItem>
                <MenuItem value="previousYear">
                  {t('trialBalance.intervals.previousYear', 'Previous year')}
                </MenuItem>
              </TextField>
            </Stack>
            <Typography variant="caption" sx={{ fontWeight: 700, textTransform: 'uppercase' }}>
              {t('trialBalance.dataToInclude', 'Data to include')}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 0.5, mb: 1.5, flexWrap: 'wrap' }}>
              <TextField
                select
                size="small"
                sx={{ width: 184 }}
                label={t('trialBalance.dimensionSet', 'Financial dimension set')}
                value="main"
                disabled
              >
                <MenuItem value="main">
                  {t('trialBalance.mainAccountSet', 'Main account set')}
                </MenuItem>
              </TextField>
              <TextField
                select
                size="small"
                sx={{ width: 184 }}
                label={t('trialBalance.postingLayer', 'Posting layer')}
                value={draft.postingLayer}
                onChange={(e) => setDraft({ ...draft, postingLayer: Number(e.target.value) })}
              >
                {POSTING_LAYERS.map((x) => (
                  <MenuItem key={x.value} value={x.value}>
                    {t(`trialBalance.layers.${x.value}`, x.label)}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
            <Button
              variant="outlined"
              size="small"
              disabled={
                query.isFetching ||
                !company ||
                !draft.fromDate ||
                !draft.toDate ||
                draft.toDate < draft.fromDate
              }
              onClick={() =>
                params && JSON.stringify(params) === JSON.stringify(draft)
                  ? void query.refetch()
                  : setParams({ ...draft })
              }
            >
              {t('trialBalance.calculate', 'Calculate balances')}
            </Button>
          </FastTab>
        </Box>
      }
      belowGridContent={
        <FastTab title={t('trialBalance.totals', 'Totals')} appearance="enterprise" sx={sectionSx}>
          <Stack direction="row" spacing={5} sx={{ py: 1.5 }}>
            {[
              [t('trialBalance.debitTotal', 'Debit total'), totals?.totalDebit ?? 0],
              [t('trialBalance.creditTotal', 'Credit total'), totals?.totalCredit ?? 0],
              [
                t('trialBalance.balance', 'Balance'),
                (totals?.totalDebit ?? 0) - (totals?.totalCredit ?? 0),
              ],
            ].map(([label, value]) => (
              <Box key={String(label)}>
                <Typography variant="caption" color="text.secondary">
                  {label}
                </Typography>
                <Typography variant="body2" sx={{ textAlign: 'right' }}>
                  {amount(Number(value))}
                </Typography>
              </Box>
            ))}
          </Stack>
        </FastTab>
      }
    />
  );
}
