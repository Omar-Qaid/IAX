import React from 'react';
import { Alert, Button, Stack, TextField } from '@mui/material';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@core/auth/useAuth';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { todayIsoDate } from '@core/utilities/dateUtils';
import { errorMessage } from '@core/errors/errorMessage';
import { AppActionDrawer } from '@shared/components/dialogs/AppActionDrawer';
import { custPaymentApi } from '../api/custPaymentApi';

export function CustPaymentReversalDrawer({
  journalNum,
  onClose,
}: {
  journalNum: string;
  onClose: () => void;
}) {
  const { t } = useAppTranslation();
  const { hasPermission } = useAuth();
  const company = useCompanyStore((s) => s.currentCompany);
  const cache = useQueryClient();
  const [date, setDate] = React.useState(todayIsoDate);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [done, setDone] = React.useState(false);
  const lock = React.useRef(false);
  const allowed = hasPermission(PERMISSIONS.CUSTOMER_PAYMENT_POST);
  const submit = async () => {
    if (!allowed || !date || lock.current || done) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await custPaymentApi.reverse(journalNum, date);
      setDone(true);
      void cache.invalidateQueries({ predicate: (q) => q.queryKey.includes(company) });
    } catch (cause) {
      setError(errorMessage(cause, t('errors.generic')));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  return (
    <AppActionDrawer
      open
      onClose={onClose}
      busy={busy}
      title={t('arOperations.reversePayment', 'Reverse customer payment')}
      width={540}
      actions={
        <>
          <Button disabled={busy} onClick={onClose}>
            {t('actions.close')}
          </Button>
          <Button
            variant="contained"
            disabled={!allowed || !date || busy || done}
            onClick={() => void submit()}
          >
            {t('arOperations.reversePayment', 'Reverse customer payment')}
          </Button>
        </>
      }
    >
      <Stack spacing={2} sx={{ p: 3 }}>
        <Alert severity="warning">
          {t(
            'arOperations.reversalHint',
            'Reverse this posted payment, including its settlements and bank movement.'
          )}
        </Alert>
        {error && <Alert severity="error">{error}</Alert>}
        {done && (
          <Alert severity="success">{t('arOperations.reversed', 'Payment reversed.')}</Alert>
        )}
        <TextField
          label={t('arOperations.journalNumber', 'Journal batch number')}
          value={journalNum}
          disabled
        />
        <TextField
          label={t('arOperations.reversalDate', 'Reversal date')}
          type="date"
          value={date}
          disabled={busy || done}
          onChange={(e) => setDate(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />
      </Stack>
    </AppActionDrawer>
  );
}
