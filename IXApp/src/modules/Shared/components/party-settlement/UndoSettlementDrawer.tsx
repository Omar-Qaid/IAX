import React from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { AppActionDrawer } from '@shared/components/dialogs/AppActionDrawer';
import { ErrorState } from '@shared/components/feedback/ErrorState';
import { LoadingState } from '@shared/components/feedback/LoadingState';
import { partySettlementApi } from './partySettlementApi';
import { monthsBefore, settlementDate, settlementMoney } from './settlementFormat';
import type { PartySettlementRole, PartySettlementRow } from './types';
import { todayIsoDate } from '@core/utilities/dateUtils';
import { errorMessage } from '@core/errors/errorMessage';

type Row = PartySettlementRow & { id: string };
type DateMode = 'latest' | 'today' | 'selected';
type ShowMode = 'all' | 'marked' | 'unmarked';
const tabs = ['overview', 'general', 'settlement'] as const;
type TabId = (typeof tabs)[number];
const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export interface UndoSettlementDrawerProps {
  open: boolean;
  role: PartySettlementRole;
  accountNum: string;
  /** Post permission of the subledger's payments; without it the list is read-only. */
  canReverse: boolean;
  onClose: () => void;
  /** Called after at least one settlement was reversed, so the caller can refresh its data. */
  onReversed?: () => void;
  /** Opens the settlement history of the account. */
  onSettlementHistory?: () => void;
}

/**
 * D365 "Undo settlement" for a customer or vendor: lists the account's settlements that can still
 * be reversed within a settlement-date range, and reverses the marked ones. A settlement voucher
 * is reversed as a whole (every transaction it settled gets its open balance back), through the
 * subledger's own reversal service, which refuses settlements that posted a cash discount,
 * exchange adjustment or penny difference.
 */
export function UndoSettlementDrawer(props: UndoSettlementDrawerProps): React.ReactElement | null {
  const company = useCompanyStore((state) => state.currentCompany);
  if (!props.open) return null;
  return <UndoSettlementContent key={`${company}:${props.role}:${props.accountNum}`} {...props} />;
}

function UndoSettlementContent({
  role,
  accountNum,
  canReverse,
  onClose,
  onReversed,
  onSettlementHistory,
}: UndoSettlementDrawerProps): React.ReactElement {
  const { t, isRtl } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const [toDate, setToDate] = React.useState(todayIsoDate);
  const [fromDate, setFromDate] = React.useState(() => monthsBefore(todayIsoDate(), 2));
  const [dateMode, setDateMode] = React.useState<DateMode>('latest');
  const [userDate, setUserDate] = React.useState(todayIsoDate);
  const [show, setShow] = React.useState<ShowMode>('all');
  const [tab, setTab] = React.useState<TabId>('overview');
  const [marked, setMarked] = React.useState<string[]>([]);
  const [activeId, setActiveId] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const busyLock = React.useRef(false);
  const [error, setError] = React.useState('');
  const [success, setSuccess] = React.useState('');
  const validRange = isoDate.test(fromDate) && isoDate.test(toDate) && fromDate <= toDate;
  const query = useQuery({
    queryKey: ['party-settlements', role, company, accountNum, 'reversible', fromDate, toDate],
    queryFn: ({ signal }) =>
      partySettlementApi.settlements(
        role,
        accountNum,
        { fromDate, toDate, reversibleOnly: true },
        signal
      ),
    enabled: Boolean(company && accountNum) && validRange,
    refetchOnWindowFocus: false,
  });
  React.useEffect(() => setMarked([]), [query.dataUpdatedAt]);

  const money = settlementMoney(isRtl);
  const rows: Row[] = (query.data ?? []).map((row) => ({ ...row, id: String(row.recId) }));
  // A settlement voucher is reversed as a whole, so marking one of its rows marks the voucher.
  const markedVouchers = [
    ...new Set(rows.filter((row) => marked.includes(row.id)).map((row) => row.settlementVoucher)),
  ];
  const isMarked = (row: Row) => markedVouchers.includes(row.settlementVoucher);
  const visible = rows.filter((row) => show === 'all' || (show === 'marked') === isMarked(row));
  const active = visible.find((row) => row.id === activeId) ?? visible[0] ?? null;
  const latest = rows
    .filter(isMarked)
    .map((row) => settlementDate(row.settlementDate))
    .sort()
    .at(-1);
  const reversalDate =
    dateMode === 'latest' ? (latest ?? '') : dateMode === 'today' ? todayIsoDate() : userDate;
  const validDate = isoDate.test(reversalDate) && (!latest || reversalDate >= latest);
  const disabled = busy || query.isFetching;
  const canPost = canReverse && !disabled && markedVouchers.length > 0 && validDate;

  const toggle = (row: Row) => {
    if (!canReverse || disabled) return;
    setActiveId(row.id);
    setMarked((current) =>
      isMarked(row)
        ? current.filter(
            (id) => rows.find((item) => item.id === id)?.settlementVoucher !== row.settlementVoucher
          )
        : [...current, row.id]
    );
  };

  const reverse = async () => {
    if (!canPost || busyLock.current) return;
    busyLock.current = true;
    setBusy(true);
    setError('');
    setSuccess('');
    const done: string[] = [];
    try {
      for (const voucher of markedVouchers) {
        await partySettlementApi.reverse(role, voucher, reversalDate);
        done.push(voucher);
      }
      setSuccess(t('partySettlement.reversed', { vouchers: done.join(', ') }));
    } catch (reason) {
      const message = errorMessage(reason, t('partySettlement.reverseFailed'));
      setError(
        done.length
          ? `${t('partySettlement.reversed', { vouchers: done.join(', ') })} ${message}`
          : message
      );
    } finally {
      busyLock.current = false;
      setBusy(false);
      if (done.length) onReversed?.();
      await query.refetch();
    }
  };

  const columns: ColumnDef<Row>[] = [
    {
      field: 'mark',
      headerName: 'partySettlement.fields.mark',
      width: 70,
      sortable: false,
      filterable: false,
      renderCell: ({ row }) => (
        <Checkbox
          size="small"
          checked={isMarked(row)}
          disabled={!canReverse || disabled}
          onClick={(event) => event.stopPropagation()}
          onChange={() => toggle(row)}
          slotProps={{
            input: { 'aria-label': `${t('partySettlement.fields.mark')} ${row.settlementVoucher}` },
          }}
        />
      ),
    },
    { field: 'voucher', headerName: 'partySettlement.fields.voucher', width: 170 },
    {
      preview: { entity: role === 'customer' ? 'customer' : 'vendor' },
      field: 'accountNum',
      headerName: 'partySettlement.fields.account',
      width: 130,
    },
    {
      field: 'company',
      headerName: 'partySettlement.fields.companyAccounts',
      width: 130,
      valueGetter: ({ row }) => row.company.toLowerCase(),
    },
    {
      field: 'settlementDate',
      headerName: 'partySettlement.fields.settlementDate',
      width: 140,
      valueGetter: ({ row }) => settlementDate(row.settlementDate),
    },
    {
      field: 'transDate',
      headerName: 'partySettlement.fields.date',
      width: 120,
      valueGetter: ({ row }) => settlementDate(row.transDate),
    },
    {
      field: 'dueDate',
      headerName: 'partySettlement.fields.dueDate',
      width: 120,
      valueGetter: ({ row }) => settlementDate(row.dueDate),
    },
    { field: 'invoice', headerName: 'partySettlement.fields.invoice', width: 150 },
    {
      field: 'amountSettledCur',
      headerName: 'partySettlement.fields.amountSettledCur',
      width: 170,
      align: 'right',
      headerAlign: 'right',
      renderCell: ({ row }) => money(row.amountSettledCur),
    },
    {
      preview: { entity: 'currency' },
      field: 'currencyCode',
      headerName: 'partySettlement.fields.currencyCode',
      width: 90,
    },
    {
      field: 'settlementVoucher',
      headerName: 'partySettlement.fields.settlementVoucher',
      width: 170,
    },
    { field: 'offsetVoucher', headerName: 'partySettlement.fields.offsetVoucher', width: 170 },
  ];
  const detail: Record<Exclude<TabId, 'overview'>, [string, (row: Row) => string][]> = {
    general: [
      ['voucher', (row) => row.voucher],
      ['invoice', (row) => row.invoice],
      ['date', (row) => settlementDate(row.transDate)],
      ['dueDate', (row) => settlementDate(row.dueDate)],
      ['account', (row) => row.accountNum],
      ['createdBy', (row) => row.createdBy],
    ],
    settlement: [
      ['settlementVoucher', (row) => row.settlementVoucher],
      ['settlementDate', (row) => settlementDate(row.settlementDate)],
      ['amountSettledCur', (row) => money(row.amountSettledCur)],
      ['amountSettledMst', (row) => money(row.amountSettledMst)],
      ['offsetVoucher', (row) => row.offsetVoucher],
      ['offsetInvoice', (row) => row.offsetInvoice],
    ],
  };
  const readOnly = (label: string, value: string) => (
    <TextField
      key={label}
      label={label}
      value={value || '—'}
      size="small"
      slotProps={{ input: { readOnly: true }, inputLabel: { shrink: true } }}
      sx={{ minWidth: 160, flex: '0 1 200px' }}
    />
  );

  return (
    <AppActionDrawer
      open
      onClose={onClose}
      busy={busy}
      width={1750}
      appearance="posting"
      viewLabel={t('partySettlement.standardView')}
      title={t('partySettlement.undoSettlement')}
      actions={
        <>
          <Button variant="contained" disabled={!canPost} onClick={() => void reverse()}>
            {t('partySettlement.actions.reverse')}
          </Button>
          <Button variant="outlined" disabled={busy} onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </>
      }
    >
      <Stack direction="row" sx={{ gap: 0.5, flexWrap: 'wrap', alignItems: 'center', my: 1 }}>
        <Button disabled={!onSettlementHistory || busy} onClick={onSettlementHistory}>
          {t('partySettlement.actions.settlementHistory')}
        </Button>
        <TextField
          select
          size="small"
          label={t('partySettlement.showMarked')}
          value={show}
          disabled={disabled}
          onChange={(event) => setShow(event.target.value as ShowMode)}
          sx={{ minWidth: 140 }}
        >
          {(['all', 'marked', 'unmarked'] as const).map((mode) => (
            <MenuItem key={mode} value={mode}>
              {t(`partySettlement.show.${mode}`)}
            </MenuItem>
          ))}
        </TextField>
      </Stack>
      <Stack direction="row" sx={{ gap: 4, flexWrap: 'wrap', mb: 1 }}>
        <Box>
          <Typography variant="overline">{t('partySettlement.reversalPostingDate')}</Typography>
          <Stack direction="row" sx={{ gap: 1 }}>
            <TextField
              select
              size="small"
              label={t('partySettlement.reversalPostingDate')}
              value={dateMode}
              disabled={busy}
              onChange={(event) => setDateMode(event.target.value as DateMode)}
              sx={{ minWidth: 160 }}
            >
              {(['latest', 'today', 'selected'] as const).map((mode) => (
                <MenuItem key={mode} value={mode}>
                  {t(`partySettlement.dateModes.${mode}`)}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              type="date"
              size="small"
              label={t('partySettlement.fields.date')}
              value={reversalDate}
              disabled={busy || dateMode !== 'selected'}
              onChange={(event) => setUserDate(event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Stack>
        </Box>
        <Box>
          <Typography variant="overline">{t('partySettlement.dateOfSettlement')}</Typography>
          <Stack direction="row" sx={{ gap: 1 }}>
            <TextField
              type="date"
              size="small"
              label={t('partySettlement.fromDate')}
              value={fromDate}
              disabled={busy}
              onChange={(event) => setFromDate(event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              type="date"
              size="small"
              label={t('partySettlement.toDate')}
              value={toDate}
              disabled={busy}
              onChange={(event) => setToDate(event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Stack>
        </Box>
      </Stack>
      {!canReverse && (
        <Alert severity="info" sx={{ mb: 1 }}>
          {t('partySettlement.noReversePermission')}
        </Alert>
      )}
      {!validRange && (
        <Alert severity="warning" sx={{ mb: 1 }}>
          {t('partySettlement.invalidRange')}
        </Alert>
      )}
      {markedVouchers.length > 0 && !validDate && (
        <Alert severity="warning" sx={{ mb: 1 }}>
          {t('partySettlement.invalidReversalDate')}
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 1 }}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" sx={{ mb: 1 }}>
          {success}
        </Alert>
      )}
      <Tabs
        value={tab}
        onChange={(_, next: TabId) => setTab(next)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ mb: 1 }}
      >
        {tabs.map((id) => (
          <Tab key={id} value={id} label={t(`partySettlement.tabs.${id}`)} disabled={busy} />
        ))}
      </Tabs>
      {!validRange ? null : query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
      ) : tab === 'overview' ? (
        <DataGrid<Row>
          rows={visible}
          columns={columns}
          height={420}
          getRowId={(row) => row.id}
          selectionMode="single"
          selectedIds={active ? [active.id] : []}
          onRowClick={(row) => setActiveId(row.id)}
          onSelectionChange={(ids) => setActiveId(String(ids.at(-1) ?? ''))}
          rowHeight={31}
          hideAddRowButton
          hideInlineEditActions
          storageKey={`party-settlement.undo-settlement.${role}`}
        />
      ) : (
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', py: 2, minHeight: 180 }}>
          {active ? (
            detail[tab].map(([key, value]) =>
              readOnly(t(`partySettlement.fields.${key}`), value(active))
            )
          ) : (
            <Typography>{t('partySettlement.noSelection')}</Typography>
          )}
        </Box>
      )}
    </AppActionDrawer>
  );
}
