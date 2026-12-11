import React from 'react';
import { Alert, Button, MenuItem, Stack, TextField } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { todayIsoDate } from '@core/utilities/dateUtils';
import { errorMessage } from '@core/errors/errorMessage';
import { ApiError } from '@core/api/apiError';
import { AppActionDrawer } from '@shared/components/dialogs/AppActionDrawer';
import { ledgerJournalApiFor } from '../../../general-ledger/journal/api/ledgerJournalApi';
import { custOpenTransApi } from '../../settlement/api/custOpenTransApi';
import { custPaymentApi, type CustRefundRequest } from '../api/custPaymentApi';

export function CustRefundDrawer({
  accountNum,
  onClose,
}: {
  accountNum: string;
  onClose: () => void;
}) {
  const company = useCompanyStore((s) => s.currentCompany);
  const { hasPermission } = useAuth();
  const { t } = useAppTranslation();
  const cache = useQueryClient();
  const [creditId, setCreditId] = React.useState('');
  const [bank, setBank] = React.useState('');
  const [journal, setJournal] = React.useState('');
  const [date, setDate] = React.useState(todayIsoDate);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [posted, setPosted] = React.useState('');
  const lock = React.useRef(false);
  const request = React.useRef<CustRefundRequest | null>(null);
  const [requestPending, setRequestPending] = React.useState(false);
  const allowed = hasPermission(PERMISSIONS.CUSTOMER_PAYMENT_POST);
  const credits = useQuery({
    queryKey: ['ar-refund-credits', company, accountNum],
    queryFn: ({ signal }) => custOpenTransApi.load(accountNum, signal),
    enabled: allowed,
  });
  const banks = useQuery({
    queryKey: ['ar-refund-banks', company],
    queryFn: ({ signal }) => custPaymentApi.bankAccounts(signal),
    enabled: allowed,
  });
  const names = useQuery({
    queryKey: ['ar-refund-journal-names', company],
    queryFn: ({ signal }) => ledgerJournalApiFor(7).names(signal),
    enabled: allowed,
  });
  const rows = (credits.data?.transactions ?? []).filter((r) => r.amountCur < 0 && !r.prepayment);
  const credit = rows.find((r) => String(r.transRecId) === creditId);
  const valid =
    allowed &&
    credit &&
    banks.data?.some((b) => b.accountId === bank && b.currencyCode === credit.currencyCode) &&
    names.data?.some((n) => n.journalName === journal) &&
    date &&
    date >= credit.transDate.slice(0, 10);
  const submit = async () => {
    if (!allowed || (!requestPending && !valid) || lock.current || posted) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      // Keep the exact request on retry after an uncertain network outcome.
      request.current ??= {
        custAccount: accountNum,
        bankAccountId: bank,
        journalName: journal,
        creditRecId: Number(creditId),
        refundDate: date,
        requestId: crypto.randomUUID(),
      };
      setRequestPending(true);
      const result = await custPaymentApi.refund(request.current);
      setPosted(`${result.journalNum} / ${result.voucher}`);
      void cache.invalidateQueries({ predicate: (q) => q.queryKey.includes(company) });
    } catch (cause) {
      if (cause instanceof ApiError && cause.status >= 400 && cause.status < 500) {
        request.current = null;
        setRequestPending(false);
      }
      setError(errorMessage(cause, t('errors.generic')));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const frozen = busy || requestPending || Boolean(posted);
  const problem = error || credits.error?.message || banks.error?.message || names.error?.message;
  return (
    <AppActionDrawer
      open
      onClose={onClose}
      busy={busy}
      title={t('arOperations.refund', 'Customer refund')}
      width={600}
      actions={
        <>
          <Button onClick={onClose} disabled={busy}>
            {t('actions.close')}
          </Button>
          <Button
            variant="contained"
            onClick={() => void submit()}
            disabled={!allowed || (!requestPending && !valid) || busy || Boolean(posted)}
          >
            {t('arOperations.postRefund', 'Post refund')}
          </Button>
        </>
      }
    >
      <Stack spacing={2} sx={{ p: 3 }}>
        <Alert severity="info">
          {t(
            'arOperations.refundHint',
            'Refund the full remaining amount of an open customer credit. The bank must use the credit currency.'
          )}
        </Alert>
        {problem && <Alert severity="error">{problem}</Alert>}
        {posted && (
          <Alert severity="success">
            {t('arOperations.posted', 'Posted')}: {posted}
          </Alert>
        )}
        <TextField label={t('fields.customerAccount')} value={accountNum} disabled />
        <TextField
          select
          label={t('arOperations.openCredit', 'Open credit')}
          value={creditId}
          disabled={frozen || credits.isFetching}
          onChange={(e) => {
            setCreditId(e.target.value);
            setBank('');
          }}
        >
          {rows.map((r) => (
            <MenuItem key={r.transRecId} value={String(r.transRecId)}>
              {r.invoice || r.voucher} — {Math.abs(r.amountCur).toFixed(2)} {r.currencyCode}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label={t('arOperations.bankAccount', 'Bank account')}
          value={bank}
          disabled={frozen || banks.isFetching}
          onChange={(e) => setBank(e.target.value)}
        >
          {(banks.data ?? [])
            .filter((b) => !credit || b.currencyCode === credit.currencyCode)
            .map((b) => (
              <MenuItem key={b.accountId} value={b.accountId}>
                {b.accountId} — {b.name}
              </MenuItem>
            ))}
        </TextField>
        <TextField
          select
          label={t('arOperations.journalName', 'Journal name')}
          value={journal}
          disabled={frozen || names.isFetching}
          onChange={(e) => setJournal(e.target.value)}
        >
          {(names.data ?? []).map((n) => (
            <MenuItem key={n.journalName} value={n.journalName}>
              {n.journalName} — {n.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label={t('arOperations.refundDate', 'Refund date')}
          type="date"
          value={date}
          disabled={frozen}
          onChange={(e) => setDate(e.target.value)}
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: { min: credit?.transDate.slice(0, 10) },
          }}
        />
        {!credits.isFetching && credits.data && !rows.length && (
          <Alert severity="info">
            {t('arOperations.noCredits', 'No refundable open credits were found.')}
          </Alert>
        )}
      </Stack>
    </AppActionDrawer>
  );
}
