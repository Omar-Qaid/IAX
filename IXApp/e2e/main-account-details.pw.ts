import { expect, test } from '@playwright/test';

test('main account details follows the six-column chart of accounts reference', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium');
  await page.setViewportSize({ width: 1858, height: 829 });
  await page.addInitScript(() => localStorage.setItem('i18nextLng', 'en'));
  await page.route('**/api/v1/MainAccount', async (route) => {
    await route.fulfill({
      json: {
        success: true,
        data: [
          {
            recId: 1,
            mainAccountId: '10000000',
            name: 'Assets',
            ledgerChartOfAccounts: 1,
            type: 1,
            currencyCode: 'SAR',
            accountCategoryRef: 0,
            reportingAccountType: 0,
            debitCreditProposal: 0,
            debitCreditCheck: 0,
            debitCreditBalanceDemand: 0,
            offsetLedgerDimension: 0,
            openingAccount: 0,
            closing: 0,
            monetary: 0,
            closeType: 0,
            consolidationMainAccount: '',
            validateCurrency: 0,
            exchangeAdjustmentRateType: 0,
            reportingExchangeAdjustmentRateType: 0,
            groupLevel01: '',
            groupLevel02: '',
            groupLevel03: '',
            activeFrom: null,
            activeTo: null,
            suspended: 0,
            userId: '',
            validateUser: 0,
            postingType: 0,
            validatePosting: 0,
          },
        ],
      },
    });
  });
  await page.route('**/api/v1/MainAccount/manual-entry', async (route) => {
    await route.fulfill({ json: { success: true, data: { '1': false } } });
  });
  await page.route('**/api/v1/LedgerChartOfAccounts', async (route) => {
    await route.fulfill({
      json: { success: true, data: [{ recId: 1, name: 'KCG', description: '' }] },
    });
  });

  await page.goto('/general-ledger/main-accounts');
  await expect(page.getByText('Main accounts - chart of accounts: KCG')).toBeVisible();
  await expect(page.getByText('10000000, Assets')).toBeVisible();
  await expect(page.getByText('Do not allow manual entry')).toBeVisible();
  await expect(page.getByText('Reporting Category Corp.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Posting validation' }).first()).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('main-account-details.png'), fullPage: true });
});
