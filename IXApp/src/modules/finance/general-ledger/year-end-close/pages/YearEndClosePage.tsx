import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField,
} from '@mui/material';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import { AppActionDrawer } from '@shared/components/dialogs/AppActionDrawer';
import { useNotifications } from '@shared/hooks/useNotifications';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { errorMessage } from '@core/errors/errorMessage';
import { ledgerApi } from '../../ledger/api/ledgerApi';
import { fiscalCalendarApi } from '../../fiscal-calendar/api/fiscalCalendarApi';
import { mainAccountApi } from '../../main-account/api/mainAccountApi';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../routes/generalLedgerRoutePaths';
import { yearEndCloseApi, type YearEndCloseHistoryRecord } from '../api/yearEndCloseApi';

interface YearEndCloseGroup {
  id: string;
  recId: number;
  groupName: string;
  fiscalCalendar: number;
  history: YearEndCloseHistoryRecord[];
}

const EMPTY_RUN = {
  fiscalCalendarYearId: '',
  retainedEarningsMainAccountId: '',
  createClosingTransaction: false,
  permanentlyCloseYear: false,
};

/**
 * D365 General ledger > Period close > Year-end close. The company ledger is the one year-end
 * close group; the history lists each run, and Run year-end close transfers the year's balances
 * to the next year's opening, with the result booked to the retained earnings main account.
 */
export function YearEndClosePage(): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const queryClient = useQueryClient();
  const { notifyError, notifySuccess } = useNotifications();
  const label = (key: string, fallback: string) => t(`yearEndClose.${key}`, fallback);
  const [runOpen, setRunOpen] = useState(false);
  const [run, setRun] = useState(EMPTY_RUN);
  const [running, setRunning] = useState(false);
  const key = `year-end-close-${company}`;
  const calendars =
    useQuery({
      queryKey: ['general-ledger', 'ledger-lookup', 'calendars', company],
      queryFn: ({ signal }) => fiscalCalendarApi.calendars(signal),
    }).data ?? [];
  const years =
    useQuery({
      queryKey: ['general-ledger', 'ledger-lookup', 'years', company],
      queryFn: ({ signal }) => fiscalCalendarApi.years(signal),
    }).data ?? [];
  const mainAccounts =
    useQuery({
      queryKey: ['general-ledger', 'ledger-lookup', 'main-accounts', company],
      queryFn: ({ signal }) => mainAccountApi.list(signal),
    }).data ?? [];

  const config = useMemo<EnterpriseListDetailsConfig<YearEndCloseGroup>>(() => {
    const calendarName = (recId: number) =>
      calendars.find((x) => x.recId === recId)?.calendarId ?? '';
    const unavailable = (id: string, text: string) => ({
      id,
      label: text,
      disabled: true,
      onClick: () => undefined,
    });
    return {
      recordTableName: 'Ledger',
      getAuditRecordId: (x) => x.recId,
      permissions: { view: PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW },
      readOnly: true,
      singleRecord: true,
      dataSource: {
        type: 'remote',
        key,
        load: async (signal) => {
          const [ledger, history] = await Promise.all([
            ledgerApi.current(signal),
            yearEndCloseApi.history(signal),
          ]);
          return ledger
            ? [
                {
                  id: String(ledger.recId),
                  recId: ledger.recId,
                  groupName: company,
                  fiscalCalendar: ledger.fiscalCalendar,
                  history,
                },
              ]
            : [];
        },
        create: () => Promise.reject(new Error(label('noTemplates', 'Not available yet.'))),
        update: (x) => Promise.resolve(x),
      },
      createRecord: () => ({ id: 'new', recId: 0, groupName: '', fiscalCalendar: 0, history: [] }),
      getPrimaryText: (x) => x.groupName,
      getSecondaryText: (x) => x.groupName,
      getValues: () => ({}),
      setValues: (x) => x,
      commands: [
        unavailable('template', label('templateSetup', 'Year-end close template setup')),
        unavailable('validate', label('validate', 'Validate year-end close')),
        {
          id: 'run',
          label: label('run', 'Run year-end close'),
          onClick: () => {
            setRun(EMPTY_RUN);
            setRunOpen(true);
          },
        },
      ],
      headerFields: [
        {
          id: 'groupName',
          width: 135,
          label: label('groupName', 'Group name'),
          type: 'display',
          disabled: true,
          getValue: (x) => x.groupName,
          setValue: (x) => x,
        },
        {
          id: 'fiscalCalendar',
          width: 135,
          label: label('fiscalCalendar', 'Fiscal calendar'),
          type: 'display',
          disabled: true,
          masterRoute: GENERAL_LEDGER_ROUTE_PATHS.FISCAL_CALENDARS,
          getValue: (x) => calendarName(x.fiscalCalendar),
          setValue: (x) => x,
        },
      ],
      sections: ({ record }) => [
        {
          id: 'history',
          title: label('history', 'Year-end close history'),
          defaultExpanded: true,
          commands: [
            {
              id: 'reverse',
              label: label('reverse', 'Reverse year-end close'),
              disabled: true,
              tooltip: t('common.notAvailableYet'),
            },
          ],
          content: (
            <Box>
              <Box component="span" title={t('common.notAvailableYet')}>
                <FormControlLabel
                  control={<Checkbox size="small" disabled />}
                  label={label('showReversed', 'Show reversed')}
                />
              </Box>
              <DataGrid
                rows={record.history.map((x) => ({ ...x, id: String(x.recId) }))}
                columns={[
                  {
                    field: 'processDateTime',
                    headerName: label('processDateTime', 'Process date/time'),
                    width: 180,
                    valueGetter: ({ row }) => row.processDateTime?.replace('T', ' ').slice(0, 19),
                  },
                  {
                    field: 'ledgerName',
                    headerName: label('ledgerName', 'Ledger name'),
                    width: 130,
                  },
                  {
                    field: 'fiscalYear',
                    headerName: label('fiscalYear', 'Fiscal year'),
                    width: 130,
                  },
                  { field: 'voucher', headerName: label('voucher', 'Voucher'), width: 180 },
                ]}
                height={420}
                hideToolbar
                hideSidebar
                hideFooter
                storageKey="general-ledger.year-end-close-history"
              />
            </Box>
          ),
        },
      ],
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calendars, company, key, t]);

  const execute = async () => {
    setRunning(true);
    try {
      const result = await yearEndCloseApi.close({
        fiscalCalendarYearId: Number(run.fiscalCalendarYearId),
        retainedEarningsMainAccountId: run.retainedEarningsMainAccountId,
        createClosingTransaction: run.createClosingTransaction,
        permanentlyCloseYear: run.permanentlyCloseYear,
      });
      notifySuccess(result.message || label('done', 'Year-end close completed.'));
      setRunOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['list-details', key] });
    } catch (error) {
      notifyError(errorMessage(error));
    } finally {
      setRunning(false);
    }
  };

  return (
    <>
      <ListDetailsPage
        variant="enterprise"
        title={label('title', 'Year-end close')}
        config={config}
      />
      <AppActionDrawer
        open={runOpen}
        onClose={() => setRunOpen(false)}
        title={label('run', 'Run year-end close')}
        appearance="posting"
        busy={running}
        actions={
          <Stack direction="row" sx={{ gap: 1 }}>
            <Button
              variant="contained"
              disabled={running || !run.fiscalCalendarYearId || !run.retainedEarningsMainAccountId}
              onClick={() => void execute()}
            >
              {t('common.ok')}
            </Button>
            <Button variant="outlined" disabled={running} onClick={() => setRunOpen(false)}>
              {t('common.cancel')}
            </Button>
          </Stack>
        }
      >
        <Stack sx={{ gap: 2, maxWidth: 320 }}>
          <Alert severity="info">
            {label(
              'runInfo',
              'Balances of the fiscal year are transferred to the opening of the next year.'
            )}
          </Alert>
          <TextField
            select
            size="small"
            label={label('fiscalYear', 'Fiscal year')}
            value={run.fiscalCalendarYearId}
            onChange={(event) => setRun({ ...run, fiscalCalendarYearId: event.target.value })}
          >
            {years.map((year) => (
              <MenuItem key={year.recId} value={String(year.recId)}>
                {year.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label={label('retainedEarnings', 'Retained earnings')}
            value={run.retainedEarningsMainAccountId}
            onChange={(event) =>
              setRun({ ...run, retainedEarningsMainAccountId: event.target.value })
            }
          >
            {mainAccounts.map((account) => (
              <MenuItem key={account.mainAccountId} value={account.mainAccountId}>
                {`${account.mainAccountId} ${account.name}`}
              </MenuItem>
            ))}
          </TextField>
          <FormControlLabel
            control={
              <Switch
                checked={run.createClosingTransaction}
                onChange={(event) =>
                  setRun({ ...run, createClosingTransaction: event.target.checked })
                }
              />
            }
            label={label('createClosingTransaction', 'Create closing transactions during transfer')}
          />
          <FormControlLabel
            control={
              <Switch
                checked={run.permanentlyCloseYear}
                onChange={(event) => setRun({ ...run, permanentlyCloseYear: event.target.checked })}
              />
            }
            label={label('permanentlyClose', 'Set fiscal year status to permanently closed')}
          />
        </Stack>
      </AppActionDrawer>
    </>
  );
}
