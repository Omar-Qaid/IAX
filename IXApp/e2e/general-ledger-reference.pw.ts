import { expect, test } from '@playwright/test';

test.setTimeout(120_000);

const line = {
  recId: 1,
  journalNumber: 'GJ-001',
  voucher: 'GL-001',
  transDate: '2026-02-19',
  yearClosed: false,
  ledgerAccount: '110100-ADMIN',
  accountName: 'Cash',
  description: 'Opening',
  currencyCode: 'SAR',
  amountCur: 100,
  amountMst: 100,
  postingType: 'Ledger',
  mainAccountId: '110100',
};
const references = [
  ['LedgerTransVoucher1', 'LedgerTransVoucher?voucher=GL-001'],
  ['LedgerTransAccount', 'LedgerTransAccount?mainAccount=110100'],
  ['LedgerTransBase', 'LedgerTransBase?voucher=GL-001'],
  ['TransactionLog', 'TransactionLog?voucher=GL-001'],
  ['AccountingSourceExplorer', 'AccountingSourceExplorer?mainAccount=110100'],
  ['Originaldocuments', 'OriginalDocuments?voucher=GL-001'],
  ['LedgerTrialBalanceListPage', 'trial-balance'],
  ['LedgerChartOfAccounts', 'charts-of-accounts'],
  ['MainAccountDetails', 'main-accounts'],
  ['MainAccountCategory', 'main-account-categories'],
  ['DimensionDetails', 'financial-dimensions'],
  ['DimensionValueDetails', 'financial-dimensions/1/values'],
  ['DimensionFocusTable', 'financial-dimension-sets'],
  ['DimensionConfigureAccountStructureListPage', 'account-structures'],
  ['DimensionConfigureAccountStructureDetailsPage', 'account-structures?record=1'],
  ['FiscalCalendars', 'fiscal-calendars'],
  ['LedgerCalendars', 'ledger-calendars'],
  ['Ledger', 'ledger'],
  ['LedgerParameters', 'parameters'],
  ['LedgerReasons', 'ledger-reasons'],
  ['Reasons', '/accounts-receivable/customer-reasons'],
  ['VendorReasons', '/accounts-payable/vendor-reasons'],
  ['TaxTrans', '/tax/TaxTrans?voucher=GL-001'],
  ['FinancialReasons', 'financial-reasons'],
  ['LedgerJournalTable', 'LedgerJournalListDaily'],
  ['LedgerJournalTransCustPaym', 'LedgerJournalTransDaily/1'],
  ['LedgerJournalSetup', 'LedgerJournalSetup'],
] as const;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('i18nextLng', 'en'));
  await page.route('http://localhost:33319/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    let data: unknown = [];
    const journal = {
      recId: 1,
      journalNum: 'GJ-001',
      journalName: 'GEN',
      name: 'General journal',
      journalType: 0,
      posted: 0,
      postedDateTime: '',
      systemBlocked: 0,
      currencyCode: 'SAR',
      offsetAccountType: 0,
      offsetLedgerDimension: 0,
      defaultDimension: 0,
      fixedOffsetAccount: 0,
      numOfLines: 0,
      dataAreaId: 'USMF',
    };
    if (path.endsWith('/LedgerJournalTable/by-type/0')) data = [journal];
    if (path.endsWith('/LedgerJournalTable/1')) data = journal;
    const raw =
      /\/(FinancialDimension|FinancialDimensionSet|AccountStructure)(\/|$)|\/LedgerSetup\//.test(
        path
      );
    if (path.endsWith('/LedgerTransVoucher')) data = [line];
    if (path.endsWith('/MainAccount'))
      data = [
        {
          recId: 1,
          mainAccountId: '110100',
          name: 'Cash',
          type: 1,
          currencyCode: 'SAR',
          accountCategoryRef: 1001,
          ledgerChartOfAccounts: 1,
          offsetLedgerDimension: 0,
          openingAccount: 0,
          postingType: 0,
          debitCreditProposal: 0,
          debitCreditCheck: 0,
          debitCreditBalanceDemand: 0,
          mandatoryPaymentReference: 0,
          validateCurrency: 0,
          validatePosting: 0,
          validateUser: 0,
          userId: '',
          activeFrom: null,
          activeTo: null,
          suspended: 0,
          closeType: 0,
          closing: 0,
          monetary: 0,
          exchangeAdjustmentRateType: 0,
          reportingExchangeAdjustmentRateType: 0,
          reportingAccountType: 0,
          consolidationMainAccount: '',
          groupLevel01: '',
          groupLevel02: '',
          groupLevel03: '',
          doNotAllowManualEntry: false,
        },
      ];
    if (path.endsWith('/origin'))
      data = [
        {
          ...line,
          id: '1',
          accountType: 'Ledger',
          account: '110100',
          name: 'Cash',
          amountReporting: 0,
          table: 'General journal account entry',
        },
      ];
    if (path.endsWith('/audit-trail'))
      data = [
        {
          createdId: 1,
          type: 'General journal',
          description: 'Opening',
          createdBy: 'Test',
          createdAt: '2026-02-19',
          journalNumber: 'GJ-001',
        },
      ];
    if (path.endsWith('/FinancialDimension'))
      data = [
        {
          recId: 1,
          name: 'Department',
          reportColumnName: 'Department',
          isCustom: true,
          useValuesFrom: '',
          copyValuesOnCreate: false,
          valueCount: 1,
          inUse: false,
        },
      ];
    if (path.endsWith('/FinancialDimension/1/values'))
      data = [
        {
          recId: 1,
          dimensionAttribute: 1,
          displayValue: 'ADMIN',
          description: 'Administration',
          activeFrom: null,
          activeTo: null,
          isSuspended: false,
          isBlockedForManualEntry: false,
          isTotal: false,
          groupDimension: '',
        },
      ];
    if (path.endsWith('/FinancialDimensionSet'))
      data = [
        {
          recId: 1,
          name: 'Main account set',
          description: 'Main accounts',
          dimensions: ['MainAccount'],
        },
      ];
    if (path.endsWith('/AccountStructure'))
      data = [
        {
          recId: 1,
          name: 'BS',
          description: 'Balance sheet',
          isDraft: false,
          isAssignedToLedger: true,
          segments: [
            { level: 1, dimension: 'MainAccount', allowedValues: '*', allowsBlank: false },
          ],
        },
      ];
    if (path.endsWith('/Ledger'))
      data = [
        {
          recId: 1,
          name: 'USMF',
          description: 'Test company',
          chartOfAccounts: 1,
          fiscalCalendar: 1,
          primaryForLegalEntity: 1,
          accountingCurrency: 'SAR',
          reportingCurrency: '',
          defaultExchangeRateType: 0,
          reportingCurrencyExchangeRateType: 0,
        },
      ];
    if (path.endsWith('/FiscalCalendar'))
      data = [{ recId: 1, calendarId: 'CAL', description: 'Calendar' }];
    if (path.endsWith('/FiscalCalendarYear'))
      data = [
        {
          recId: 1,
          fiscalCalendar: 1,
          name: '2026',
          startDate: '2026-01-01',
          endDate: '2026-12-31',
        },
      ];
    if (path.endsWith('/FiscalCalendarPeriod'))
      data = [
        {
          recId: 1,
          fiscalCalendar: 1,
          fiscalCalendarYear: 1,
          name: 'Period 1',
          shortName: 'Jan',
          type: 0,
          startDate: '2026-01-01',
          endDate: '2026-01-31',
          month: 1,
          quarter: 1,
        },
      ];
    if (path.endsWith('/LedgerChartOfAccounts'))
      data = [
        { recId: 1, name: 'COA', description: 'Chart of accounts', mainAccountFormatMask: '' },
      ];
    if (path.endsWith('/MainAccountCategory'))
      data = [
        {
          recId: 1,
          accountCategory: 'CASH',
          description: 'Cash',
          accountCategoryRef: 1001,
          accountCategoryDisplayOrder: 1,
          accountType: 1,
          closed: 0,
        },
      ];
    if (path.endsWith('/ReasonTable'))
      data = [
        {
          recId: 1,
          reason: 'CORRECT',
          description: 'Correction',
          ledger: 1,
          cust: 1,
          vend: 1,
          bank: 0,
        },
      ];
    if (path.endsWith('/LedgerParameters'))
      data = [
        { recId: 1, checkVoucher: 1, checkContinuous: 1, dataAreaId: 'USMF', rowVersion: 'AQ==' },
      ];
    await route.fulfill({ json: raw ? data : { success: true, data } });
  });
});

for (const [reference, path] of references) {
  test(`GL reference render: ${reference}`, async ({ page }, info) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width: 1873, height: 837 });
    await page.goto(path.startsWith('/') ? path : `/general-ledger/${path}`, { timeout: 60_000 });
    const main = page.locator('main');
    if (reference === 'LedgerJournalSetup') {
      await expect(main.getByText('Journal names:', { exact: true })).toBeVisible({
        timeout: 60_000,
      });
    } else {
      await expect(main.locator('h1').first()).toBeVisible({ timeout: 60_000 });
    }
    await expect(main.getByText(/Unexpected Application Error|Something went wrong/i)).toHaveCount(
      0
    );
    await page.evaluate(() => document.fonts.ready);
    const bounds = await main.boundingBox();
    if (!bounds) throw new Error('Missing page bounds');
    await page.setViewportSize({
      width: Math.round(1873 * 2 - bounds.width),
      height: Math.round(837 * 2 - bounds.height),
    });
    await main.screenshot({ path: info.outputPath(`${reference}.png`), animations: 'disabled' });
    expect(errors).toEqual([]);
  });
}

test('voucher selection enables its General tab and transaction-origin drilldown', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto('/general-ledger/LedgerTransVoucher?voucher=GL-001', { timeout: 60_000 });
  const main = page.locator('main');
  await main.getByText('110100-ADMIN', { exact: true }).first().click();
  await main.getByRole('tab', { name: 'General', exact: true }).click();
  await expect(main.getByText('Cash', { exact: true }).first()).toBeVisible();
  await main.getByRole('button', { name: 'Transaction origin', exact: true }).click();
  await expect(page).toHaveURL(/LedgerTransBase\?voucher=GL-001&transDate=2026-02-19/);
  await expect(main.getByText('General journal account entry', { exact: true })).toBeVisible();
});

test('trial balance Calculate and Period use the calculated range', async ({ page }) => {
  test.setTimeout(120_000);
  await page.route('http://localhost:33319/api/v1/LedgerTrialBalance*', async (route) => {
    const url = new URL(route.request().url());
    expect(url.searchParams.get('fromDate')).toBe('2026-02-01');
    expect(url.searchParams.get('toDate')).toBe('2026-02-28');
    await route.fulfill({
      json: {
        fromDate: '2026-02-01',
        toDate: '2026-02-28',
        postingLayer: 0,
        accountingCurrency: 'SAR',
        totalDebit: 100,
        totalCredit: 0,
        balanced: false,
        lines: [
          {
            mainAccountId: '110100',
            name: 'Cash',
            debit: 100,
            credit: 0,
            openingDebit: 0,
            openingCredit: 0,
            debitBalance: 100,
            creditBalance: 0,
          },
        ],
      },
    });
  });
  await page.goto('/general-ledger/trial-balance', { timeout: 60_000 });
  await page.getByLabel('From date', { exact: true }).fill('2026-02-01');
  await page.getByLabel('To date', { exact: true }).fill('2026-02-28');
  await page.getByRole('button', { name: 'Calculate balances' }).click();
  await page.getByText('110100', { exact: true }).click();
  await page.getByRole('button', { name: 'Period', exact: true }).click();
  await expect(page).toHaveURL(/mainAccount=110100&fromDate=2026-02-01&toDate=2026-02-28/);
});

test('voucher Transactions opens the selected main account, including a general journal voucher', async ({
  page,
}) => {
  await page.goto('/general-ledger/LedgerTransVoucher?voucher=GL-001');
  await page.locator('main').getByText('110100-ADMIN', { exact: true }).click();
  await page.getByRole('button', { name: 'Transactions', exact: true }).click();
  await expect(page).toHaveURL(/LedgerTransAccount\?mainAccount=110100/);
});

test('account structures overview opens its selected detail and keeps saved structure read-only', async ({
  page,
}) => {
  await page.goto('/general-ledger/account-structures');
  await page.locator('main').getByText('BS', { exact: true }).click();
  await expect(page).toHaveURL(/account-structures\?record=1/);
  await expect(
    page.locator('main').getByRole('button', { name: 'Edit', exact: true })
  ).toBeDisabled();
});

test('main account categories provides the reference grid and linked-account action', async ({
  page,
}) => {
  await page.goto('/general-ledger/main-account-categories');
  const main = page.locator('main');
  await main.getByText('CASH', { exact: true }).click();
  await main.getByRole('button', { name: 'Link main accounts', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog').getByText(/CASH/).first()).toBeVisible();
});
