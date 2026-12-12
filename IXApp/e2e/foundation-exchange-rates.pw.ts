import { expect, test } from '@playwright/test';

test('exchange rates persist by type and pair, validate rates and survive reload', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => localStorage.setItem('i18nextLng', 'en'));
  const pairs = [
    {
      recId: 10,
      exchangeRateType: 1,
      fromCurrencyCode: 'USD',
      toCurrencyCode: 'SAR',
      exchangeRateDisplayFactor: 1,
      rowVersion: 'PAIR',
    },
    {
      recId: 20,
      exchangeRateType: 2,
      fromCurrencyCode: 'EUR',
      toCurrencyCode: 'SAR',
      exchangeRateDisplayFactor: 1,
      rowVersion: 'OTHER',
    },
  ];
  let rates = [
    {
      recId: 100,
      exchangeRateCurrencyPair: 10,
      exchangeRateValue: 3.75,
      validFrom: '2026-01-01',
      validTo: '2154-12-31',
      rowVersion: 'RATE',
    },
    {
      recId: 200,
      exchangeRateCurrencyPair: 20,
      exchangeRateValue: 4.5,
      validFrom: '2026-01-01',
      validTo: '2154-12-31',
      rowVersion: 'OTHER',
    },
  ];
  let creates = 0;
  await page.route('http://localhost:33319/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    let data: unknown = [];
    if (path.endsWith('/ExchangeRateType'))
      data = [
        { recId: 1, name: 'Default', description: 'Daily rates' },
        { recId: 2, name: 'Budget', description: 'Budget rates' },
      ];
    if (path.endsWith('/Currency'))
      data = ['USD', 'SAR', 'EUR'].map((currencyCode, index) => ({
        recId: index + 1,
        currencyCode,
        txt: currencyCode,
      }));
    if (path.endsWith('/ExchangeRateCurrencyPair')) data = pairs;
    if (path.endsWith('/ExchangeRateCurrencyPair/10') && request.method() === 'PUT') {
      const input = request.postDataJSON();
      expect(input.rowVersion).toBe('PAIR');
      expect(input.exchangeRateType).toBe(1);
      data = input;
    }
    if (path.endsWith('/ExchangeRate')) {
      data = rates;
      if (request.method() === 'POST') {
        const input = request.postDataJSON();
        expect(input.exchangeRateCurrencyPair).toBe(10);
        expect(input.exchangeRateValue).toBe(3.8);
        expect(input.id).toBeUndefined();
        const row = { ...input, recId: 101, rowVersion: 'NEW' };
        rates = [...rates, row];
        data = row;
        creates++;
      }
    }
    await route.fulfill({ json: { success: true, data } });
  });
  await page.goto('/foundation/exchange-rates');
  const main = page.locator('main');
  await expect(main.getByText('3.75 SAR / 1 USD', { exact: true })).toBeVisible({
    timeout: 60_000,
  });
  await expect(main.getByText('4.5 SAR / 1 EUR', { exact: true })).toHaveCount(0);
  await main.getByRole('combobox', { name: 'Exchange rate type', exact: true }).click();
  await page.getByRole('option', { name: 'Budget', exact: true }).click();
  await expect(main.getByText('4.5 SAR / 1 EUR', { exact: true })).toBeVisible();
  await main.getByRole('combobox', { name: 'Exchange rate type', exact: true }).click();
  await page.getByRole('option', { name: 'Default', exact: true }).click();
  await expect(main.getByText('3.75 SAR / 1 USD', { exact: true })).toBeVisible();
  await main.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(
    main.getByRole('combobox', { name: 'Exchange rate type', exact: true })
  ).toBeDisabled();
  await main.getByRole('button', { name: 'Add', exact: true }).click();
  await main.getByRole('spinbutton').fill('-1');
  await main.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(
    main.getByText('Enter an exchange rate greater than zero.', { exact: true }).first()
  ).toBeVisible();
  expect(creates).toBe(0);
  await main.getByRole('spinbutton').fill('3.8');
  await main.getByRole('button', { name: 'Save', exact: true }).click();
  await expect.poll(() => creates).toBe(1);
  await expect(main.getByRole('button', { name: 'Edit', exact: true })).toBeEnabled();
  await page.reload();
  await expect(main.getByText('3.8 SAR / 1 USD', { exact: true })).toBeVisible();
  await main.getByLabel('From date', { exact: true }).fill('2027-01-01');
  await expect(main.getByText('3.75 SAR / 1 USD', { exact: true })).toBeVisible();
});
