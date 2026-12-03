import { expect, test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

const paymentTerms = [
  '07 Days',
  '105 Days',
  '120 Days',
  '30 Days',
  '60 Days',
  '75 Days',
  '90 Days',
  'Advance',
  'D0',
].map((code, index) => ({
  recId: index + 1,
  paymTermId: code,
  description: code,
  numOfMonths: 0,
  numOfDays: parseInt(code) || 0,
  paymMethod: 0,
  cash: 0,
  cutOffDay: 0,
  dataAreaId: 'USMF',
  rowVersion: 'AQ==',
  recVersion: 1,
}));
const methods = ['Cash', 'Check', 'SPAN', 'Transfer'].map((code, index) => ({
  recId: index + 1,
  paymMode: code,
  name: code,
  discGraceDays: 0,
  accountType: 0,
  paymStatus: 0,
  paymentType: 0,
  typeOfDraft: 0,
  dataAreaId: 'USMF',
  rowVersion: 'AQ==',
  recVersion: 1,
}));
const cases = [
  {
    image: 'Identification_AccountNum',
    path: '/accounts-receivable/customer-bank-accounts/C-001',
    title: 'Customer bank accounts',
    width: 1873,
    height: 837,
  },
  {
    image: 'VendParameters',
    path: '/accounts-payable/vendor-parameters',
    title: 'Accounts payable parameters',
    width: 1876,
    height: 839,
  },
  {
    image: 'CashDisc',
    path: '/accounts-receivable/cash-discounts',
    title: 'Cash discounts',
    width: 1874,
    height: 839,
  },
  {
    image: 'PaymSched',
    path: '/accounts-receivable/payment-schedules',
    title: 'Payment schedules',
    width: 1877,
    height: 839,
  },
  {
    image: 'PaymTerm',
    path: '/accounts-receivable/customer-payment-terms',
    title: 'Terms of payment',
    width: 1876,
    height: 841,
  },
  {
    image: 'CustPaymMode',
    path: '/accounts-receivable/customer-payment-methods',
    title: /methods of payment/i,
    width: 1877,
    height: 838,
  },
  {
    image: 'CustParameters',
    path: '/accounts-receivable/customer-parameters',
    title: 'Accounts receivable parameters',
    width: 1876,
    height: 838,
  },
];

for (const reference of cases) {
  test(`reference geometry: ${reference.image}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-chromium');
    test.setTimeout(120_000);
    await page.setViewportSize({ width: reference.width, height: reference.height });
    await page.addInitScript(() => localStorage.setItem('i18nextLng', 'en'));
    await page.route('http://localhost:33319/api/**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      const data = path.endsWith('/PaymTerm')
        ? paymentTerms
        : path.endsWith('/CustPaymMode')
          ? methods
          : path.endsWith('/CustParameters')
            ? [
                {
                  recId: 1,
                  key: 0,
                  dataAreaId: 'USMF',
                  rowVersion: 'AQ==',
                  recVersion: 1,
                  paymTermId: '07 Days',
                  paymMode: 'Cash',
                  currencyCode: 'SAR',
                  creditLimit: 0,
                  salesOrderType: 3,
                  reservation: 0,
                },
              ]
            : path.endsWith('/VendParameters')
              ? [
                  {
                    recId: 7,
                    key: 0,
                    dataAreaId: 'USMF',
                    rowVersion: 'AQ==',
                    postingProfile: 'GEN',
                  },
                ]
              : [];
      await route.fulfill({ json: { success: true, data } });
    });
    await page.goto(reference.path);
    await expect(page.locator('main h1').first()).toBeVisible({ timeout: 60_000 });
    if (reference.image === 'PaymTerm' || reference.image === 'CustPaymMode')
      await expect(page.getByRole('button', { name: 'Edit', exact: true })).toBeEnabled();
    const main = page.locator('main');
    const bounds = await main.boundingBox();
    if (!bounds) throw new Error('Missing page content bounds');
    await page.setViewportSize({
      width: Math.round(reference.width * 2 - bounds.width),
      height: Math.round(reference.height * 2 - bounds.height),
    });
    await page.evaluate(() => document.fonts.ready);
    await main.screenshot({
      path: info.outputPath(`${reference.image}.png`),
      animations: 'disabled',
    });
    const metrics = await main
      .locator('h1, h2, [role="heading"], button, input, [role="tab"]')
      .evaluateAll((elements) =>
        elements.map((element) => {
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return {
            tag: element.tagName,
            label: element.getAttribute('aria-label') || element.textContent?.trim(),
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
            fontSize: style.fontSize,
            fontFamily: style.fontFamily,
            disabled: element.hasAttribute('disabled'),
          };
        })
      );
    await writeFile(
      info.outputPath(`${reference.image}-geometry.json`),
      JSON.stringify(metrics, null, 2)
    );
    await expect(page.getByText('Something went wrong', { exact: true })).toHaveCount(0);
  });
}
