import React from 'react';
import { Alert, Button, Stack, TextField } from '@mui/material';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { todayIsoDate } from '@core/utilities/dateUtils';
import { errorMessage } from '@core/errors/errorMessage';
import { AppActionDrawer } from '@shared/components/dialogs/AppActionDrawer';
import { freeTextInvoiceApi, type FreeTextInvoice } from '../api/freeTextInvoiceApi';
import { freeTextInvoiceQueryKeys } from '../../queries/accountsReceivableQueryKeys';
import { ACCOUNTS_RECEIVABLE_ROUTE_PATHS as paths } from '../../routes/accountsReceivableRoutePaths';

export function FreeTextInvoiceCorrectionDrawer({
  invoice,
  company,
  onClose,
}: {
  invoice: FreeTextInvoice;
  company: string;
  onClose: () => void;
}) {
  const { t } = useAppTranslation();
  const { hasPermission } = useAuth();
  const cache = useQueryClient();
  const navigate = useNavigate();
  const [date, setDate] = React.useState(() =>
    [todayIsoDate(), invoice.invoiceDate.slice(0, 10)].sort().at(-1)!
  );
  const [busy, setBusy] = React.useState(false);
  const lock = React.useRef(false);
  const [error, setError] = React.useState('');
  const allowed = invoice.posted && hasPermission(PERMISSIONS.FREE_TEXT_INVOICE_CREATE);
  const submit = async () => {
    if (!allowed || lock.current || !date || date < invoice.invoiceDate.slice(0, 10)) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const saved = await freeTextInvoiceApi.correct(invoice.recId, {
        customerAccount: invoice.customerAccount,
        invoiceAccount: invoice.invoiceAccount,
        currencyCode: invoice.currencyCode,
        invoiceDate: date,
        description: invoice.description,
        paymentTerms: invoice.paymentTerms,
        paymentMethod: invoice.paymentMethod,
        postingProfile: invoice.postingProfile,
        defaultDimension: invoice.defaultDimension,
        taxGroup: invoice.taxGroup,
        lines: invoice.lines.map(
          ({
            description,
            quantity,
            unitPrice,
            ledgerDimension,
            defaultDimension,
            taxGroup,
            taxItemGroup,
          }) => ({
            description,
            quantity,
            unitPrice,
            ledgerDimension,
            defaultDimension,
            taxGroup,
            taxItemGroup,
          })
        ),
      });
      cache.setQueryData(freeTextInvoiceQueryKeys.invoice(company, String(saved.recId)), saved);
      void cache.invalidateQueries({ queryKey: freeTextInvoiceQueryKeys.list(company) });
      navigate(`${paths.freeTextInvoice(saved.recId)}?edit=true`);
      onClose();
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
      title={t('arOperations.correctInvoice', 'Correct invoice')}
      width={520}
      actions={
        <>
          <Button disabled={busy} onClick={onClose}>
            {t('actions.cancel')}
          </Button>
          <Button
            variant="contained"
            disabled={!allowed || busy || !date || date < invoice.invoiceDate.slice(0, 10)}
            onClick={() => void submit()}
          >
            {t('arOperations.createCorrection', 'Create correction')}
          </Button>
        </>
      }
    >
      <Stack spacing={2} sx={{ p: 3 }}>
        <Alert severity="info">
          {t(
            'arOperations.correctionHint',
            'Create an editable correction from this invoice. Review the lines and post the correction to reverse the original and post the replacement.'
          )}
        </Alert>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label={t('freeTextInvoices.invoiceDate', 'Invoice date')}
          type="date"
          value={date}
          disabled={busy}
          onChange={(e) => setDate(e.target.value)}
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: { min: invoice.invoiceDate.slice(0, 10) },
          }}
        />
      </Stack>
    </AppActionDrawer>
  );
}
