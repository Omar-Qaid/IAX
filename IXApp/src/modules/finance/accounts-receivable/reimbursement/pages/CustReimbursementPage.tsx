import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Divider,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { ledgerJournalNameApi } from '@modules/finance/general-ledger/journal/api/ledgerJournalNameApi';
import {
  custReimbursementApi,
  type CustReimbursementLine,
  type CustReimbursementResult,
} from '../api/custReimbursementApi';
import { todayIsoDate } from '@core/utilities/dateUtils';
import { errorMessage } from '@core/errors/errorMessage';

const DAILY_JOURNAL = 0;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box sx={{ mb: 2 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
        {title}
      </Typography>
      <Divider sx={{ mb: 1.5 }} />
      {children}
    </Box>
  );
}

/**
 * D365 Accounts receivable > Periodic tasks > Reimbursement: moves customers' credit balances to
 * their linked vendor accounts, to be paid from Accounts payable. Batch processing is not in scope.
 */
export function CustReimbursementPage(): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const [summarizeCustomer, setSummarizeCustomer] = useState(false);
  const [includeDebit, setIncludeDebit] = useState(false);
  const [custAccount, setCustAccount] = useState('');
  const [custGroup, setCustGroup] = useState('');
  const [journalName, setJournalName] = useState('');
  const [transDate, setTransDate] = useState(() => todayIsoDate());
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<CustReimbursementResult | null>(null);
  const journals = useQuery({
    queryKey: ['ledger-journal-names', company, 'daily'],
    queryFn: async ({ signal }) =>
      (await ledgerJournalNameApi.list(signal)).filter((x) => x.journalType === DAILY_JOURNAL),
  });

  const run = async () => {
    setRunning(true);
    setError('');
    try {
      setResult(
        await custReimbursementApi.run({
          summarizeCustomer,
          includeCustomersWithDebit: includeDebit,
          custAccount: custAccount.trim() || undefined,
          custGroup: custGroup.trim() || undefined,
          journalName,
          transDate,
          requestId: `REIMB-${Date.now()}`,
        })
      );
    } catch (caught) {
      const message = (caught as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(message ?? (errorMessage(caught, t('errors.generic'))));
    } finally {
      setRunning(false);
    }
  };

  const columns: ColumnDef<CustReimbursementLine>[] = [
    { field: 'custAccount', headerName: t('reimbursement.columns.customer', 'Customer'), width: 130 },
    { field: 'vendAccount', headerName: t('reimbursement.columns.vendor', 'Vendor'), width: 130 },
    { field: 'amount', headerName: t('reimbursement.columns.amount', 'Amount'), width: 120 },
    { field: 'voucher', headerName: t('reimbursement.columns.voucher', 'Voucher'), width: 160 },
    {
      field: 'skippedReason',
      headerName: t('reimbursement.columns.result', 'Result'),
      flex: 1,
      minWidth: 220,
      renderCell: ({ row }) =>
        row.skippedReason ?? t('reimbursement.transferred', 'Transferred to vendor'),
    },
  ];

  return (
    <Box sx={{ p: 2, maxWidth: 760 }}>
      <Typography variant="caption" color="text.secondary">
        {t('pages.customerParameters.standardView', 'Standard view')}
      </Typography>
      <Typography variant="h6" sx={{ mb: 2 }}>
        {t('reimbursement.title', 'Reimbursement')}
      </Typography>

      <Section title={t('reimbursement.parameters', 'Parameters')}>
        <Stack direction="row" spacing={4} sx={{ flexWrap: 'wrap' }}>
          <FormControlLabel
            control={<Switch checked={summarizeCustomer} onChange={(e) => setSummarizeCustomer(e.target.checked)} />}
            label={t('reimbursement.summarizeCustomer', 'Summarize customer')}
          />
          <FormControlLabel
            control={<Switch checked={includeDebit} onChange={(e) => setIncludeDebit(e.target.checked)} />}
            label={t('reimbursement.includeDebit', 'Include customers with outstanding debit transactions')}
          />
        </Stack>
        <Stack direction="row" spacing={2} sx={{ mt: 1.5 }}>
          <TextField
            select
            size="small"
            label={t('reimbursement.journalName', 'Journal name')}
            value={journalName}
            onChange={(e) => setJournalName(e.target.value)}
            sx={{ minWidth: 220 }}
            required
          >
            {(journals.data ?? []).map((x) => (
              <MenuItem key={x.journalName} value={x.journalName}>
                {x.journalName} {x.name ? `- ${x.name}` : ''}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            size="small"
            type="date"
            label={t('reimbursement.date', 'Date')}
            value={transDate}
            onChange={(e) => setTransDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Stack>
      </Section>

      <Section title={t('reimbursement.recordsToInclude', 'Records to include')}>
        <Typography variant="overline">{t('reimbursement.customers', 'Customers')}</Typography>
        <Stack spacing={1.5} sx={{ maxWidth: 260 }}>
          <TextField
            size="small"
            label={t('reimbursement.customerAccount', 'Customer account')}
            value={custAccount}
            onChange={(e) => setCustAccount(e.target.value)}
          />
          <TextField
            size="small"
            label={t('reimbursement.customerGroup', 'Customer group')}
            value={custGroup}
            onChange={(e) => setCustGroup(e.target.value)}
          />
        </Stack>
      </Section>

      <Section title={t('reimbursement.background', 'Run in the background')}>
        <Alert severity="info" sx={{ mb: 1 }}>
          {t('reimbursement.batchNotInScope', 'Batch processing is not available; the reimbursement runs now.')}
        </Alert>
        <FormControlLabel
          control={<Switch checked={false} disabled />}
          label={t('reimbursement.batchProcessing', 'Batch processing')}
        />
      </Section>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      <Stack direction="row" spacing={1} sx={{ mb: 2, justifyContent: 'flex-end' }}>
        <Button variant="contained" onClick={() => void run()} disabled={running || !journalName}>
          {t('common.ok', 'OK')}
        </Button>
      </Stack>

      {result && (
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            {t('reimbursement.total', 'Total reimbursed')}: {result.totalReimbursed}
          </Typography>
          <DataGrid
            rows={result.customers}
            columns={columns}
            getRowId={(row) => row.custAccount}
            height={300}
          />
        </Box>
      )}
    </Box>
  );
}
