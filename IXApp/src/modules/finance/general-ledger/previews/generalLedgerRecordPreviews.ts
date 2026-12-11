import { listRecordLoader, registerRecordPreview } from '@shared/components/record-preview';
import { GENERAL_LEDGER_ROUTE_PATHS } from '@modules/finance/general-ledger/routes/generalLedgerRoutePaths';
import { mainAccountApi } from '../main-account/api/mainAccountApi';
import { mainAccountCategoryApi } from '../main-account-category/api/mainAccountCategoryApi';
import { ledgerChartOfAccountsApi } from '../chart-of-accounts/api/ledgerChartOfAccountsApi';
import { ledgerJournalNameApi } from '../journal/api/ledgerJournalNameApi';
import { reasonTableApi } from '../reasons/api/reasonTableApi';
import { fiscalCalendarApi } from '../fiscal-calendar/api/fiscalCalendarApi';
import { financialDimensionApi } from '../dimensions/api/financialDimensionApi';

/** Record preview entities (D365 hover cards) owned by General ledger. */
export const GENERAL_LEDGER_RECORD_PREVIEWS = {
  MAIN_ACCOUNT: 'mainAccount',
  MAIN_ACCOUNT_CATEGORY: 'mainAccountCategory',
  CHART_OF_ACCOUNTS: 'ledgerChartOfAccounts',
  JOURNAL_NAME: 'ledgerJournalName',
  REASON: 'reasonTable',
  FINANCIAL_DIMENSION: 'financialDimension',
  FISCAL_CALENDAR: 'fiscalCalendar',
} as const;

// No master route: fields that link to Main accounts hold ledger dimension IDs, not account
// numbers, so the card is opted in with previewEntity where the value is a main account.
registerRecordPreview('mainAccount', {
  load: listRecordLoader(mainAccountApi.list, (record) => record.mainAccountId),
  fields: [
    {
      labelKey: 'fields.mainAccount',
      defaultLabel: 'Main account',
      value: 'mainAccountId',
      lookup: true,
    },
    { labelKey: 'fields.name', defaultLabel: 'Name', value: 'name' },
  ],
});

registerRecordPreview('mainAccountCategory', {
  masterRoute: GENERAL_LEDGER_ROUTE_PATHS.MAIN_ACCOUNT_CATEGORIES,
  load: listRecordLoader(mainAccountCategoryApi.list, (record) => String(record.recId)),
  fields: [
    {
      labelKey: 'fields.mainAccountCategory',
      defaultLabel: 'Main account category',
      value: 'accountCategory',
      lookup: true,
    },
    { labelKey: 'fields.description', defaultLabel: 'Description', value: 'description' },
  ],
});

registerRecordPreview('ledgerChartOfAccounts', {
  masterRoute: GENERAL_LEDGER_ROUTE_PATHS.CHARTS_OF_ACCOUNTS,
  load: listRecordLoader(ledgerChartOfAccountsApi.list, (record) => String(record.recId)),
  fields: [
    {
      labelKey: 'fields.chartOfAccounts',
      defaultLabel: 'Chart of accounts',
      value: 'name',
      lookup: true,
    },
    { labelKey: 'fields.description', defaultLabel: 'Description', value: 'description' },
  ],
});

registerRecordPreview('ledgerJournalName', {
  masterRoute: GENERAL_LEDGER_ROUTE_PATHS.LEDGER_JOURNAL_SETUP,
  load: listRecordLoader(ledgerJournalNameApi.list, (record) => record.journalName),
  fields: [
    { labelKey: 'fields.journalName', defaultLabel: 'Name', value: 'journalName', lookup: true },
    { labelKey: 'fields.description', defaultLabel: 'Description', value: 'name' },
  ],
});

registerRecordPreview('reasonTable', {
  masterRoute: GENERAL_LEDGER_ROUTE_PATHS.LEDGER_REASONS,
  load: listRecordLoader(reasonTableApi.list, (record) => record.reason),
  fields: [
    { labelKey: 'fields.reasonCode', defaultLabel: 'Reason code', value: 'reason', lookup: true },
    { labelKey: 'fields.description', defaultLabel: 'Description', value: 'description' },
  ],
});

registerRecordPreview('financialDimension', {
  load: listRecordLoader(financialDimensionApi.list, (record) => record.name),
  fields: [
    { labelKey: 'fields.dimension', defaultLabel: 'Dimension', value: 'name', lookup: true },
    {
      labelKey: 'fields.reportColumnName',
      defaultLabel: 'Report column name',
      value: 'reportColumnName',
    },
  ],
});

registerRecordPreview('fiscalCalendar', {
  masterRoute: GENERAL_LEDGER_ROUTE_PATHS.FISCAL_CALENDARS,
  load: listRecordLoader(fiscalCalendarApi.calendars, (record) => String(record.recId)),
  fields: [
    {
      labelKey: 'ledger.fiscalCalendar',
      defaultLabel: 'Fiscal calendar',
      value: 'calendarId',
      lookup: true,
    },
    { labelKey: 'fields.description', defaultLabel: 'Description', value: 'description' },
  ],
});
