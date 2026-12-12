import React from 'react';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {
  Alert,
  Box,
  Button,
  FormControlLabel,
  Popover,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { actionPaneControlSx } from '@shared/components/action-pane/actionPaneControlStyles';
import { voucherReversalApi } from '../api/ledgerTransVoucherApi';
import { todayIsoDate } from '@core/utilities/dateUtils';

export interface ReverseVoucherFlyoutProps {
  /** The selected voucher line; the flyout is disabled without one. */
  voucher: { voucher: string; transDate: string } | null;
  canReverse: boolean;
  onReversed: (journalNum: string) => void;
  /** Action pane caption; Transactions for <account> names it "Reverse transaction". */
  triggerLabel?: string;
}


/**
 * D365 Voucher transactions > Reverse transactions: a flyout that reports how many vouchers and
 * lines can be reversed, takes "Use existing dates for reversal", the reversal date and a reason
 * comment, and reverses the voucher. Only a voucher posted from a general journal is reversed here;
 * the server explains any other voucher (for example an invoice) instead of approximating it.
 */
export function ReverseVoucherFlyout({
  voucher,
  canReverse,
  onReversed,
  triggerLabel,
}: ReverseVoucherFlyoutProps): React.ReactElement {
  const { t } = useAppTranslation();
  const label = (key: string, fallback: string) => t(`ledgerTransVoucher.reverse.${key}`, fallback);
  const queryClient = useQueryClient();
  const company = useCompanyStore((state) => state.currentCompany);
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const [useExistingDate, setUseExistingDate] = React.useState(false);
  const [reversalDate, setReversalDate] = React.useState(todayIsoDate);
  const [reasonComment, setReasonComment] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');

  const preview = useQuery({
    queryKey: ['voucher-reversal-preview', company, voucher?.voucher, voucher?.transDate],
    queryFn: ({ signal }) =>
      voucherReversalApi.preview(voucher!.voucher, voucher!.transDate, signal),
    enabled: Boolean(anchor && voucher && company && canReverse),
    staleTime: 0,
  });
  const blocked = preview.data?.error ?? '';
  const dateMissing = !useExistingDate && !reversalDate;
  const canSubmit = Boolean(
    canReverse && company && voucher && preview.data && !preview.isFetching &&
    !preview.isError && !blocked && preview.data.vouchers > 0 && !dateMissing && !busy
  );

  const close = () => {
    if (busy) return;
    setAnchor(null);
    setError('');
  };

  const reverse = async () => {
    if (!voucher || !canSubmit) return;
    setBusy(true);
    setError('');
    try {
      const result = await voucherReversalApi.reverse({
        voucher: voucher.voucher,
        transDate: voucher.transDate,
        useExistingDate,
        reversalDate: useExistingDate ? null : reversalDate,
        reasonComment: reasonComment.trim(),
      });
      await Promise.all([
        ['ledger-trans-voucher', company],
        ['ledger-trans-account', company],
        ['accounting-source-explorer', company],
        ['transaction-origin', company],
        ['audit-trail', company],
        ['voucher-reversal-preview', company],
        ['general-ledger', 'trial-balance', company],
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      await queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === 'ledger-journals' && query.queryKey[2] === company,
      });
      setAnchor(null);
      setReasonComment('');
      if (useCompanyStore.getState().currentCompany === company) onReversed(result.journalNum);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : label('failed', 'The voucher could not be reversed.')
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        size="small"
        variant="text"
        endIcon={<ExpandMoreIcon />}
        disabled={!voucher || !canReverse}
        onClick={(event) => setAnchor(event.currentTarget)}
        aria-haspopup="dialog"
        aria-expanded={Boolean(anchor)}
        sx={actionPaneControlSx}
      >
        {triggerLabel ?? t('ledgerTransVoucher.actions.reverseTransactions')}
      </Button>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { width: 316, p: 1.25 } } }}
      >
        <Stack spacing={1} role="dialog" aria-label={label('title', 'Reverse transactions')}>
          <Typography sx={{ fontSize: '1.05rem', fontWeight: 600 }}>
            {label('title', 'Reverse transactions')}
          </Typography>
          {preview.isLoading ? (
            <Typography sx={{ fontSize: '0.75rem' }}>{label('checking', 'Checking...')}</Typography>
          ) : preview.isError ? (
            <Alert severity="error">{preview.error.message}</Alert>
          ) : blocked ? (
            <Alert severity="warning">{blocked}</Alert>
          ) : (
            <Typography sx={{ fontSize: '0.75rem' }}>
              {t('ledgerTransVoucher.reverse.summary', {
                defaultValue:
                  '{{vouchers}} vouchers containing a total of {{lines}} lines could be reversed:',
                vouchers: preview.data?.vouchers ?? 0,
                lines: preview.data?.lines ?? 0,
              })}
            </Typography>
          )}
          <Box>
            <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>
              {label('useExistingDates', 'Use existing dates for reversal')}
            </Typography>
            <FormControlLabel
              control={
                <Switch
                  size="small"
                  checked={useExistingDate}
                  disabled={busy}
                  onChange={(event) => setUseExistingDate(event.target.checked)}
                  slotProps={{
                    input: {
                      'aria-label': label('useExistingDates', 'Use existing dates for reversal'),
                    },
                  }}
                />
              }
              label={useExistingDate ? t('common.yes', 'Yes') : t('common.no', 'No')}
            />
          </Box>
          <TextField
            size="small"
            type="date"
            label={label('reversalDate', 'Reversal date')}
            value={useExistingDate ? (voucher?.transDate.slice(0, 10) ?? '') : reversalDate}
            disabled={useExistingDate || busy}
            onChange={(event) => setReversalDate(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ width: 160 }}
          />
          <TextField
            size="small"
            label={label('reasonComment', 'Reason comment')}
            value={reasonComment}
            disabled={busy}
            onChange={(event) => setReasonComment(event.target.value)}
            slotProps={{ htmlInput: { maxLength: 40 } }}
          />
          {error && <Alert severity="error">{error}</Alert>}
          <Box>
            <Button
              variant="outlined"
              size="small"
              disabled={!canSubmit}
              onClick={() => void reverse()}
            >
              {label('reverse', 'Reverse')}
            </Button>
          </Box>
        </Stack>
      </Popover>
    </>
  );
}
