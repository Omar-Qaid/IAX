import React from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  ListItemText,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { errorMessage } from '@core/errors/errorMessage';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import { ActionPaneButton } from '@shared/components/action-pane/ActionPaneButton';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { AppActionDrawer } from '@shared/components/dialogs/AppActionDrawer';
import { AppDialog } from '@shared/components/dialogs/AppDialog';
import { useNotifications } from '@shared/hooks/useNotifications';
import { currencyApi } from '../../../foundation/currency/api/currencyApi';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../routes/generalLedgerRoutePaths';
import {
  LEDGER_EXCH_ADJ_MAIN_ACCOUNTS,
  ledgerExchAdjApi,
  type LedgerExchAdjLine,
  type LedgerExchAdjRecord,
  type LedgerExchAdjRequest,
} from '../api/ledgerExchAdjApi';

type Row = LedgerExchAdjRecord & { id: string };

const today = () => new Date().toISOString().slice(0, 10);
const monthStart = () => `${today().slice(0, 8)}01`;
const newRun = (): LedgerExchAdjRequest & { showAllCurrencies: boolean; preview: boolean } => ({
  fromDate: monthStart(),
  toDate: today(),
  dateOfRate: today(),
  mainAccounts: 0,
  currencies: [],
  excludeReportingCurrency: false,
  showAllCurrencies: false,
  preview: false,
});

/**
 * D365 General ledger > Currencies > Foreign currency revaluation (LedgerExchAdj): the history of
 * revaluation runs, the run dialog with Preview before posting, voucher transactions, reversal and
 * the Reviewed mark with notes.
 */
export function ForeignCurrencyRevaluationPage(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const permitted = hasPermission(PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW);
  const { t, isRtl } = useAppTranslation();
  const { notifyError, notifySuccess } = useNotifications();
  const label = (key: string, fallback: string) => t(`ledgerExchAdj.${key}`, fallback);
  const [selected, setSelected] = React.useState<Row | null>(null);
  const [runOpen, setRunOpen] = React.useState(false);
  const [run, setRun] = React.useState(newRun);
  const [busy, setBusy] = React.useState(false);
  const [previewLines, setPreviewLines] = React.useState<LedgerExchAdjLine[] | null>(null);
  const [notes, setNotes] = React.useState<string | null>(null);
  const query = useQuery({
    queryKey: ['ledger-exch-adj', company],
    queryFn: ({ signal }) => ledgerExchAdjApi.list(signal),
    enabled: permitted && Boolean(company),
  });
  const currencies =
    useQuery({
      queryKey: ['ledger-exch-adj', 'currencies', company],
      queryFn: ({ signal }) => currencyApi.list(signal),
      enabled: runOpen,
    }).data ?? [];
  if (!permitted) return <Alert severity="warning">{t('partyBalance.accessDenied')}</Alert>;

  const number = new Intl.NumberFormat(isRtl ? 'ar-SA' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const yesNo = (value: boolean) => (value ? t('common.yes', 'Yes') : t('common.no', 'No'));
  const mainAccountsLabel = (value: number) => {
    const key = LEDGER_EXCH_ADJ_MAIN_ACCOUNTS[value] ?? 'all';
    return label(`mainAccounts.${key}`, key);
  };
  const date = (value?: string) => value?.slice(0, 10) ?? '';
  const rows: Row[] = (query.data ?? []).map((row) => ({ ...row, id: String(row.recId) }));
  const refresh = async () => {
    const data = await query.refetch();
    const next = data.data?.find((row) => row.recId === selected?.recId);
    setSelected(next ? { ...next, id: String(next.recId) } : null);
  };
  const execute = async (action: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      const result = (await action()) as { message?: string } | undefined;
      notifySuccess(result?.message || done);
      await refresh();
      return true;
    } catch (error) {
      notifyError(errorMessage(error));
      return false;
    } finally {
      setBusy(false);
    }
  };
  const request = (): LedgerExchAdjRequest => ({
    fromDate: run.fromDate,
    toDate: run.toDate,
    dateOfRate: run.dateOfRate,
    mainAccounts: run.mainAccounts,
    currencies: run.showAllCurrencies ? [] : run.currencies,
    excludeReportingCurrency: run.excludeReportingCurrency,
  });
  const post = async () => {
    if (
      await execute(() => ledgerExchAdjApi.post(request()), label('posted', 'Revaluation posted.'))
    ) {
      setRunOpen(false);
      setPreviewLines(null);
    }
  };
  const submitRun = async () => {
    if (!run.preview) return post();
    setBusy(true);
    try {
      setPreviewLines(await ledgerExchAdjApi.preview(request()));
    } catch (error) {
      notifyError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const columns: ColumnDef<Row>[] = [
    {
      field: 'processDateTime',
      headerName: label('processDate', 'Process date'),
      width: 170,
      valueGetter: ({ row }) => row.processDateTime?.replace('T', ' ').slice(0, 19),
    },
    { field: 'legalEntity', headerName: label('legalEntity', 'Legal entity'), width: 110 },
    {
      field: 'fromDate',
      headerName: label('fromDate', 'From date'),
      width: 120,
      valueGetter: ({ row }) => date(row.fromDate),
    },
    {
      field: 'toDate',
      headerName: label('toDate', 'To date'),
      width: 120,
      valueGetter: ({ row }) => date(row.toDate),
    },
    {
      field: 'dateOfRate',
      headerName: label('dateOfRate', 'Date of rate'),
      width: 120,
      valueGetter: ({ row }) => date(row.dateOfRate),
    },
    {
      field: 'mainAccounts',
      headerName: label('mainAccountsToRevalue', 'Main accounts to revalue'),
      width: 170,
      valueGetter: ({ row }) => mainAccountsLabel(row.mainAccounts),
    },
    {
      field: 'currencies',
      headerName: label('currenciesRevalued', 'Currencies revalued'),
      width: 160,
      valueGetter: ({ row }) => row.currencies || label('allCurrencies', 'All'),
    },
    { field: 'voucher', headerName: label('voucher', 'Voucher'), width: 140 },
    {
      field: 'reversed',
      headerName: label('reversal', 'Reversal'),
      width: 90,
      valueGetter: ({ row }) => yesNo(row.reversed),
    },
    {
      field: 'reviewed',
      headerName: label('reviewed', 'Reviewed'),
      width: 90,
      valueGetter: ({ row }) => yesNo(row.reviewed),
    },
    { field: 'notes', headerName: label('notes', 'Notes'), width: 240 },
  ];
  const previewColumns: ColumnDef<LedgerExchAdjLine & { id: string }>[] = [
    { field: 'ledgerAccount', headerName: label('ledgerAccount', 'Ledger account'), width: 150 },
    { field: 'name', headerName: t('fields.name', 'Name'), width: 180 },
    { field: 'currencyCode', headerName: label('currency', 'Currency'), width: 90 },
    ...(
      [
        ['transactionBalance', label('transactionBalance', 'Amount in transaction currency')],
        ['accountingBalance', label('accountingBalance', 'Amount in accounting currency')],
        ['revaluedAmount', label('revaluedAmount', 'Revalued amount')],
        ['adjustment', label('adjustment', 'Unrealized gain/loss')],
      ] as const
    ).map(([field, headerName]) => ({
      field,
      headerName,
      width: 160,
      align: 'right' as const,
      renderCell: ({ row }: { row: LedgerExchAdjLine }) => number.format(Number(row[field] ?? 0)),
    })),
    {
      field: 'gainLossAccount',
      headerName: label('gainLossAccount', 'Offset account'),
      width: 140,
    },
  ];

  const actionPane = (
    <>
      <ActionPaneButton
        label={t('common.edit', 'Edit')}
        disabled={!selected || busy}
        onClick={() => setNotes(selected?.notes ?? '')}
      />
      <ActionPaneButton
        label={label('title', 'Foreign currency revaluation')}
        disabled={busy}
        onClick={() => {
          setRun(newRun());
          setPreviewLines(null);
          setRunOpen(true);
        }}
      />
      <ActionPaneButton
        label={label('voucherTransactions', 'Voucher transactions')}
        disabled={!selected?.voucher}
        onClick={() =>
          navigate(
            `${GENERAL_LEDGER_ROUTE_PATHS.VOUCHER_TRANSACTIONS}?voucher=${encodeURIComponent(
              selected?.voucher ?? ''
            )}`
          )
        }
      />
      <ActionPaneButton
        label={label('reverseTransactions', 'Reverse transactions')}
        disabled={!selected || selected.reversed || busy}
        onClick={() =>
          selected &&
          void execute(
            () => ledgerExchAdjApi.reverse(selected.recId),
            label('reversedDone', 'Revaluation reversed.')
          )
        }
      />
      <ActionPaneButton
        label={label('reviewed', 'Reviewed')}
        selected={selected?.reviewed}
        disabled={!selected || busy}
        onClick={() =>
          selected &&
          void execute(
            () => ledgerExchAdjApi.update(selected.recId, !selected.reviewed, selected.notes),
            t('common.saved', 'Saved.')
          )
        }
      />
    </>
  );

  const switchField = (
    key: 'showAllCurrencies' | 'preview' | 'excludeReportingCurrency',
    text: string
  ) => (
    <FormControlLabel
      labelPlacement="top"
      sx={{ alignItems: 'flex-start', ml: 0 }}
      label={text}
      control={
        <Switch
          size="small"
          checked={run[key]}
          onChange={(event) => setRun({ ...run, [key]: event.target.checked })}
        />
      }
    />
  );
  const dateField = (key: 'fromDate' | 'toDate' | 'dateOfRate', text: string) => (
    <TextField
      size="small"
      type="date"
      label={text}
      value={run[key]}
      onChange={(event) => setRun({ ...run, [key]: event.target.value })}
      slotProps={{ inputLabel: { shrink: true } }}
    />
  );

  return (
    <SimpleListPage<Row>
      title={label('title', 'Foreign currency revaluation')}
      recordTableName="LedgerExchAdj"
      actionPane={actionPane}
      enterpriseConfig={{
        readOnly: true,
        getAuditRecordId: (row) => row.recId,
        getRecordTitle: (row) => `${row.voucher} : ${date(row.toDate)}`,
        contextLabel: label('title', 'Foreign currency revaluation'),
      }}
      columns={columns}
      dataSource={{ type: 'controlled', rows, refresh: () => void query.refetch() }}
      loading={query.isFetching}
      error={query.isError ? query.error.message : null}
      onRetry={() => void query.refetch()}
      dataGridProps={{
        storageKey: 'general-ledger.foreign-currency-revaluation',
        selectionMode: 'single',
        selectedIds: selected ? [selected.id] : [],
        onSelectionChange: (ids) =>
          setSelected(rows.find((row) => row.id === String(ids[0])) ?? null),
      }}
      dialogs={
        <>
          <AppActionDrawer
            open={runOpen}
            onClose={() => setRunOpen(false)}
            title={label('title', 'Foreign currency revaluation')}
            appearance="posting"
            busy={busy}
            actions={
              <Stack direction="row" sx={{ gap: 1 }}>
                <Button
                  variant="contained"
                  disabled={busy || !run.fromDate || !run.toDate || !run.dateOfRate}
                  onClick={() => void submitRun()}
                >
                  {t('common.ok', 'OK')}
                </Button>
                <Button variant="outlined" disabled={busy} onClick={() => setRunOpen(false)}>
                  {t('common.cancel', 'Cancel')}
                </Button>
              </Stack>
            }
          >
            <Stack sx={{ gap: 2 }}>
              <Typography variant="subtitle2">
                {label('revaluationInformation', 'Revaluation information')}
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                {dateField('fromDate', label('fromDate', 'From date'))}
                {dateField('dateOfRate', label('dateOfRate', 'Date of rate'))}
                {dateField('toDate', label('toDate', 'To date'))}
              </Box>
              <TextField
                select
                size="small"
                label={label('mainAccountsToRevalue', 'Main accounts to revalue')}
                value={run.mainAccounts}
                onChange={(event) => setRun({ ...run, mainAccounts: Number(event.target.value) })}
                sx={{ maxWidth: 240 }}
              >
                {LEDGER_EXCH_ADJ_MAIN_ACCOUNTS.map((key, index) => (
                  <MenuItem key={key} value={index}>
                    {mainAccountsLabel(index)}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                size="small"
                label={label('legalEntity', 'Legal entity')}
                value={company}
                disabled
                sx={{ maxWidth: 240 }}
              />
              {switchField('showAllCurrencies', label('showAllCurrencies', 'Show all currencies'))}
              <TextField
                select
                size="small"
                label={label('currenciesToRevalue', 'Currencies to revalue')}
                value={run.currencies}
                disabled={run.showAllCurrencies}
                onChange={(event) =>
                  setRun({ ...run, currencies: event.target.value as unknown as string[] })
                }
                slotProps={{
                  select: {
                    multiple: true,
                    renderValue: (value) => (value as string[]).join(', '),
                  },
                }}
                sx={{ maxWidth: 240 }}
              >
                {currencies.map((currency) => (
                  <MenuItem key={currency.currencyCode} value={currency.currencyCode}>
                    <Checkbox
                      size="small"
                      checked={run.currencies.includes(currency.currencyCode)}
                    />
                    <ListItemText primary={currency.currencyCode} secondary={currency.txt} />
                  </MenuItem>
                ))}
              </TextField>
              {switchField('preview', label('previewBeforePosting', 'Preview before posting'))}
              {switchField(
                'excludeReportingCurrency',
                label('excludeReporting', 'Exclude reporting currency adjustments')
              )}
              <Typography variant="subtitle2" title={t('common.notAvailableYet')}>
                {label('recordsToInclude', 'Records to include')}
              </Typography>
              <Typography variant="subtitle2">
                {label('runInBackground', 'Run in the background')}
              </Typography>
              <Box title={t('common.notAvailableYet')}>
                <FormControlLabel
                  labelPlacement="top"
                  sx={{ alignItems: 'flex-start', ml: 0 }}
                  label={label('batchProcessing', 'Batch processing')}
                  control={<Switch size="small" disabled />}
                />
              </Box>
            </Stack>
          </AppActionDrawer>
          <AppDialog
            open={previewLines !== null}
            onClose={() => setPreviewLines(null)}
            title={label('preview', 'Foreign currency revaluation preview')}
            maxWidth="lg"
            fullWidth
            actions={
              <>
                <Button
                  variant="contained"
                  disabled={busy || !previewLines?.length}
                  onClick={() => void post()}
                >
                  {label('post', 'Post')}
                </Button>
                <Button disabled={busy} onClick={() => setPreviewLines(null)}>
                  {t('common.cancel', 'Cancel')}
                </Button>
              </>
            }
          >
            <DataGrid
              rows={(previewLines ?? []).map((line) => ({
                ...line,
                id: `${line.ledgerDimension}-${line.currencyCode}`,
              }))}
              columns={previewColumns}
              height={360}
              hideToolbar
              hideSidebar
              hideFooter
              storageKey="general-ledger.foreign-currency-revaluation-preview"
            />
          </AppDialog>
          <AppDialog
            open={notes !== null}
            onClose={() => setNotes(null)}
            title={label('notes', 'Notes')}
            maxWidth="sm"
            fullWidth
            actions={
              <>
                <Button
                  variant="contained"
                  disabled={busy || !selected}
                  onClick={() =>
                    selected &&
                    void execute(
                      () => ledgerExchAdjApi.update(selected.recId, selected.reviewed, notes ?? ''),
                      t('common.saved', 'Saved.')
                    ).then((ok) => ok && setNotes(null))
                  }
                >
                  {t('common.save', 'Save')}
                </Button>
                <Button disabled={busy} onClick={() => setNotes(null)}>
                  {t('common.cancel', 'Cancel')}
                </Button>
              </>
            }
          >
            <TextField
              fullWidth
              multiline
              minRows={3}
              value={notes ?? ''}
              onChange={(event) => setNotes(event.target.value)}
            />
          </AppDialog>
        </>
      }
    />
  );
}
