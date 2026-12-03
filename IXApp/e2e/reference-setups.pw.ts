import { expect, test } from '@playwright/test';

for (const setup of [
  {
    endpoint: 'CashDisc',
    path: 'cash-discounts',
    key: 'cashDiscCode',
    label: 'Cash discount',
    field: 'Discount percentage',
    property: 'discPct',
    description: 'Description',
    role: 'spinbutton' as const,
  },
  {
    endpoint: 'PaymSched',
    path: 'payment-schedules',
    key: 'name',
    label: 'Payment schedule',
    field: 'Number of payments',
    property: 'numOfPayment',
    description: 'Description',
    role: 'spinbutton' as const,
  },
  {
    endpoint: 'CustBankAccount',
    path: 'customer-bank-accounts/C-001',
    key: 'accountId',
    label: 'Bank account',
    field: 'Bank account number',
    property: 'accountNum',
    description: 'Name',
    role: 'textbox' as const,
  },
]) {
  test(`${setup.endpoint}: create, cancel, failed save, retry and delete`, async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'desktop-chromium');
    test.setTimeout(180_000);
    page.setDefaultTimeout(15_000);
    page.setDefaultNavigationTimeout(60_000);
    await page.addInitScript(() => localStorage.setItem('i18nextLng', 'en'));
    let rows: Record<string, unknown>[] = [];
    let rejectUpdate = true;
    let updates = 0;
    await page.route('http://localhost:33319/api/**', async (route) => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      let data: unknown = [];
      if (path.endsWith(`/${setup.endpoint}`)) {
        if (request.method() === 'GET') data = rows;
        if (request.method() === 'POST') {
          const input = request.postDataJSON();
          expect(input[setup.key]).toBe('REF01');
          if (setup.endpoint === 'CustBankAccount') expect(input.custAccount).toBe('C-001');
          rows = [{ ...input, recId: 42, rowVersion: 'AQ==', preservedSetting: 123 }];
          data = rows[0];
        }
      }
      if (path.endsWith(`/${setup.endpoint}/42`)) {
        if (request.method() === 'PUT') {
          if (rejectUpdate) {
            rejectUpdate = false;
            await route.fulfill({
              status: 422,
              json: { success: false, message: 'Reference save rejected' },
            });
            return;
          }
          const input = request.postDataJSON();
          expect(input.preservedSetting).toBe(123);
          expect(input.rowVersion).toBe('AQ==');
          rows = [input];
          updates++;
          data = input;
        }
        if (request.method() === 'DELETE') {
          rows = [];
          data = true;
        }
      }
      await route.fulfill({ json: { success: true, data } });
    });
    await page.goto(`/accounts-receivable/${setup.path}`);
    const command = (name: string) => page.getByRole('button', { name, exact: true });
    await expect(command('New')).toBeVisible({ timeout: 60_000 });
    await command('New').click();
    await command('Cancel').click();
    expect(rows).toHaveLength(0);
    await command('New').click();
    await command('Save').click();
    expect(rows).toHaveLength(0);
    await page.getByRole('textbox', { name: setup.label, exact: true }).fill('REF01');
    await page
      .getByRole('textbox', { name: setup.description, exact: true })
      .fill('Reference setup');
    await page.getByRole(setup.role, { name: setup.field, exact: true }).fill('5');
    await command('Save').click();
    await expect(command('Edit')).toBeEnabled();
    expect(rows).toHaveLength(1);
    await command('Edit').click();
    await page.getByRole(setup.role, { name: setup.field, exact: true }).fill('8');
    await command('Cancel').click();
    expect(String(rows[0][setup.property])).toBe('5');
    await command('Edit').click();
    await page.getByRole(setup.role, { name: setup.field, exact: true }).fill('10');
    await command('Save').click();
    await expect(page.getByText('Reference save rejected', { exact: false }).first()).toBeVisible();
    await expect(page.getByRole(setup.role, { name: setup.field, exact: true })).toHaveValue('10');
    await command('Save').click();
    await expect.poll(() => updates).toBe(1);
    await page.reload();
    await expect(command('Edit')).toBeEnabled({ timeout: 60_000 });
    expect(String(rows[0][setup.property])).toBe('10');
    await command('Delete').click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
    await expect.poll(() => rows.length).toBe(0);
  });
}

test('vendor parameters preserve identity and persisted fields through save and reload', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'desktop-chromium');
  test.setTimeout(120_000);
  await page.addInitScript(() => localStorage.setItem('i18nextLng', 'en'));
  let record: Record<string, unknown> = {
    recId: 7,
    key: 0,
    dataAreaId: 'USMF',
    rowVersion: 'AQ==',
    partition: 44,
    postingProfile: 'GEN',
    mandatoryTaxGroup: 0,
  };
  let saves = 0;
  await page.route('http://localhost:33319/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    let data: unknown = [];
    if (path.endsWith('/VendParameters')) data = [record];
    if (path.endsWith('/VendParameters/7') && request.method() === 'PUT') {
      record = request.postDataJSON();
      saves++;
      expect(record.partition).toBe(44);
      expect(record.rowVersion).toBe('AQ==');
      expect(request.headers()['x-company']).toBe('USMF');
      data = record;
    }
    await route.fulfill({ json: { success: true, data } });
  });
  await page.goto('/accounts-payable/vendor-parameters');
  await expect(page.getByRole('heading', { name: 'Accounts payable parameters' })).toBeVisible({
    timeout: 60_000,
  });
  await page.getByRole('textbox', { name: 'Posting profile', exact: true }).fill('NEW');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect.poll(() => saves).toBe(1);
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Posting profile', exact: true })).toHaveValue(
    'NEW',
    { timeout: 60_000 }
  );
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
});
