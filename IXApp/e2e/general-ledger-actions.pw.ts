import { expect, test } from '@playwright/test';

test.setTimeout(120_000);
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('i18nextLng', 'en'));
  await page.route('http://localhost:33319/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const fixtures: Record<string, unknown> = {
      Ledger: [{ recId: 1, name: 'USMF', fiscalCalendar: 1, accountingCurrency: 'SAR' }],
      FiscalCalendar: [{ recId: 1, calendarId: 'CAL', description: 'Calendar' }],
      FiscalCalendarYear: [
        {
          recId: 1,
          fiscalCalendar: 1,
          name: '2026',
          startDate: '2026-01-01',
          endDate: '2026-12-31',
        },
      ],
      FiscalCalendarPeriod: [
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
      ],
      FinancialDimension: [
        {
          recId: 1,
          name: 'Department',
          reportColumnName: 'Department',
          isCustom: true,
          useValuesFrom: '',
          copyValuesOnCreate: false,
          valueCount: 1,
        },
      ],
      MainAccountCategory: [
        {
          recId: 1,
          accountCategory: 'CASH',
          description: 'Cash',
          accountCategoryRef: 1001,
          accountCategoryDisplayOrder: 1,
          accountType: 1,
          closed: 0,
        },
      ],
    };
    const data = fixtures[path.split('/').at(-1)!] ?? [];
    await route.fulfill({
      json: path.endsWith('/FinancialDimension') ? data : { success: true, data },
    });
  });
});

test('dimension set editing adds and orders dimensions before saving', async ({ page }) => {
  let saved: unknown;
  let record = {
    recId: 1,
    name: 'Main account set',
    description: 'Main accounts',
    dimensions: ['MainAccount'],
  };
  await page.route('http://localhost:33319/api/v1/FinancialDimensionSet**', async (route) => {
    if (route.request().method() === 'PUT') {
      saved = route.request().postDataJSON();
      record = { ...record, ...(saved as typeof record) };
      await route.fulfill({ json: record });
    } else await route.fulfill({ json: [record] });
  });
  await page.goto('/general-ledger/financial-dimension-sets');
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page
    .getByRole('list', { name: 'Available financial dimensions' })
    .getByText('Department')
    .click();
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeDisabled();
  await page
    .getByRole('list', { name: 'Selected financial dimensions' })
    .getByText('Department')
    .click();
  await page.getByRole('button', { name: 'Move up', exact: true }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect.poll(() => saved).toMatchObject({ dimensions: ['Department', 'MainAccount'] });
});

test('ledger calendar changes the selected period to On hold', async ({ page }) => {
  let status = 0;
  await page.route('http://localhost:33319/api/v1/LedgerFiscalCalendarPeriod**', async (route) => {
    if (route.request().method() === 'POST') {
      expect(new URL(route.request().url()).pathname).toBe(
        '/api/v1/LedgerFiscalCalendarPeriod/11/status'
      );
      status = route.request().postDataJSON().status;
      await route.fulfill({ json: { success: true, data: true } });
    } else
      await route.fulfill({
        json: { success: true, data: [{ recId: 11, ledger: 1, fiscalCalendarPeriod: 1, status }] },
      });
  });
  await page.goto('/general-ledger/ledger-calendars');
  await page.getByRole('button', { name: 'Update period status', exact: true }).click();
  await page.getByRole('menuitem', { name: 'On hold', exact: true }).click();
  await expect.poll(() => status).toBe(1);
  await expect(page.locator('main').getByText('On hold', { exact: true })).toBeVisible();
});

test('trial balance and category grid remain usable in Arabic at tablet width', async ({
  page,
}, info) => {
  await page.goto('/general-ledger/trial-balance');
  await page.evaluate(() => localStorage.setItem('i18nextLng', 'ar'));
  // Remove the English init script by using a new page in the same context after setting storage.
  const arabic = await page.context().newPage();
  await arabic.setViewportSize({ width: 1024, height: 900 });
  await arabic.route('http://localhost:33319/api/**', async (route) => {
    const rows = route.request().url().endsWith('/MainAccountCategory')
      ? [
          {
            recId: 1,
            accountCategory: 'CASH',
            description: 'Cash',
            accountCategoryRef: 1001,
            accountCategoryDisplayOrder: 1,
            accountType: 1,
            closed: 0,
          },
        ]
      : [];
    await route.fulfill({ json: { success: true, data: rows } });
  });
  await arabic.goto('/general-ledger/trial-balance');
  await expect(arabic.locator('main h1')).toBeVisible();
  await expect(arabic.locator('main')).toHaveCSS('direction', 'rtl');
  await expect(arabic.getByRole('button', { name: 'حساب الأرصدة', exact: true })).toBeVisible();
  await arabic.locator('main').screenshot({ path: info.outputPath('trial-balance-ar.png') });
  await arabic.goto('/general-ledger/main-account-categories');
  await expect(arabic.locator('main').getByText('CASH', { exact: true })).toBeVisible();
  const caption = await arabic
    .locator('main')
    .getByText('فئات الحسابات الرئيسية', { exact: true })
    .boundingBox();
  const heading = await arabic.locator('main h1').boundingBox();
  expect(caption).not.toBeNull();
  expect(heading).not.toBeNull();
  expect(heading!.y).toBeGreaterThanOrEqual(caption!.y + caption!.height);
  await arabic.locator('main').screenshot({ path: info.outputPath('categories-ar.png') });
});
