import { expect, test } from '@playwright/test';

const setups = [
  {
    path: 'payment-terms',
    endpoint: 'PaymTerm',
    title: 'Terms of payment',
    row: { paymTermId: 'NET7', description: '7 days', numOfDays: 7, numOfMonths: 0, paymMethod: 0 },
  },
  {
    path: 'payment-days',
    endpoint: 'PaymDay',
    title: 'Payment days',
    row: { paymDayId: 'FRIDAY', description: 'Friday' },
  },
  {
    path: 'payment-schedules',
    endpoint: 'PaymSched',
    title: 'Payment schedules',
    row: {
      name: 'MONTHLY',
      description: 'Monthly',
      numOfPayment: 2,
      payBy: 2,
      periodUnit: 2,
      qtyUnit: 1,
    },
  },
  {
    path: 'cash-discounts',
    endpoint: 'CashDisc',
    title: 'Cash discounts',
    row: {
      cashDiscCode: '2D10',
      description: '2 percent within 10 days',
      numOfMonths: 0,
      numOfDays: 10,
      discPct: 2,
      cashDiscLedgerDimension: 0,
    },
  },
];

for (const setup of setups) {
  test(`shared Foundation ${setup.path} renders its saved record`, async ({ page }, info) => {
    test.setTimeout(90_000);
    await page.addInitScript(() => localStorage.setItem('i18nextLng', 'en'));
    await page.route('http://localhost:33319/api/**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      await route.fulfill({
        json: {
          success: true,
          data: path.endsWith(`/${setup.endpoint}`) ? [{ recId: 1, ...setup.row }] : [],
        },
      });
    });
    await page.goto(`/foundation/${setup.path}`);
    const main = page.locator('main');
    await expect(main.getByRole('button', { name: 'Edit', exact: true })).toBeEnabled({
      timeout: 60_000,
    });
    await main.getByRole('button', { name: 'Edit', exact: true }).click();
    await expect(main.getByRole('textbox', { name: 'Description', exact: true })).toHaveValue(
      setup.row.description
    );
    if (setup.endpoint === 'PaymTerm') {
      await expect(
        main.getByRole('spinbutton', { name: 'Cutoff day', exact: true })
      ).toBeDisabled();
      await expect(main.getByRole('spinbutton', { name: 'Days', exact: true })).toHaveValue('7');
    }
    await main.getByRole('button', { name: 'Cancel', exact: true }).click();
    await main.screenshot({ path: info.outputPath(`${setup.path}.png`), animations: 'disabled' });
  });
}
