import { test, expect } from '@playwright/test';
test.setTimeout(120_000);
const order = {
  transferId: 'TR-001',
  transferStatus: 0,
  inventLocationIdFrom: '11',
  inventLocationIdTransit: 'TRANSIT',
  inventLocationIdTo: '12',
  shipDate: '2026-12-07',
  receiveDate: '2026-12-08',
  lineCount: 1,
  lines: [
    {
      lineNum: 1,
      itemId: 'A',
      unitId: 'ea',
      qtyTransfer: 10,
      qtyShipped: 0,
      qtyRemainShip: 10,
      qtyReceived: 0,
      qtyRemainReceive: 10,
      remainStatus: 0,
      inventTransId: 'IT1',
      inventTransIdTransitTo: '',
      inventTransIdTransitFrom: '',
      inventTransIdReceive: '',
    },
  ],
};
const onHand = (warehouse: string, qty: number) => ({
  id: warehouse,
  itemNumber: 'A',
  productName: 'Inventory test item',
  searchName: 'TEST',
  site: '1',
  warehouse,
  location: '',
  batchNumber: '',
  serialNumber: '',
  inventoryStatus: '',
  licensePlate: '',
  physicalInventory: qty,
  physicalReserved: 0,
  availablePhysical: qty,
  orderedInTotal: 0,
  onOrder: 0,
  orderedReserved: 0,
  availableForReservation: qty,
  totalAvailable: qty,
  inventoryUnit: 'ea',
  productIdentification: 'A',
});
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('i18nextLng')) localStorage.setItem('i18nextLng', 'en');
  });
  await page.route('http://localhost:33319/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    let data: unknown = [];
    if (path.endsWith('/InventOnHand/list')) data = [onHand('11', 4), onHand('12', 6)];
    if (path.endsWith('/InventTrans/list'))
      data = [
        {
          recId: 1,
          itemNumber: 'A',
          physicalDate: '2026-12-07',
          financialDate: '',
          reference: 'Transfer',
          referenceNumber: 'TR-001',
          inventTransId: 'IT1',
          quantity: 4,
          unit: 'ea',
          unitPrice: 2,
          unitCost: 2,
          costAmount: 8,
          physicalCostAmount: 8,
          postedCostAmount: 0,
          costAdjustmentAmount: 0,
          site: '1',
          warehouse: '11',
          batchNumber: '',
          serialNumber: '',
          currencyCode: 'SAR',
          dataAreaId: 'USMF',
        },
      ];
    if (path.endsWith('/InventTransferOrder')) data = [order];
    if (path.endsWith('/InventTransferOrder/TR-001')) data = order;
    if (path.endsWith('/InventJournal/lookups'))
      data = {
        journalNames: [],
        items: [{ code: 'A', description: 'Inventory test item', unit: 'ea' }],
        sites: [{ code: '1', description: 'Site 1' }],
        warehouses: [
          { code: '11', description: 'Source' },
          { code: '12', description: 'Destination' },
        ],
        units: [{ code: 'ea', description: 'Each' }],
        defaultJournalNames: {},
      };
    if (path.endsWith('/inventory-costing/closings'))
      data = [
        {
          recId: 1,
          transDate: '2026-11-30',
          executed: '2026-12-01',
          voucher: 'CLOSE-001',
          scopeItemId: '',
          periodCode: '',
          runNum: 1,
          adjustmentType: 2,
          inventCostStatus: 1,
          cancellation: false,
          cancelClosing: false,
          active: true,
          runRecalculation: false,
        },
      ];
    if (path.endsWith('/InventModelGroup'))
      data = [
        {
          id: 'FIFO',
          modelGroupId: 'FIFO',
          name: 'FIFO stocked items',
          itemProdReservation: 0,
          pdsPickCriteria: 0,
          pickingListBatchExpirationDateValidationRule: 0,
          mcrReservation: 0,
          pdsVendorCheckItem: 0,
          pdsDispositionCode: '',
          inventModel: 0,
          stockedProduct: true,
          postOnHandPhysical: true,
          postOnHandFinancial: true,
        },
      ];
    const raw = path.includes('/InventTransferOrder');
    await route.fulfill({ json: raw ? data : { success: true, data } });
  });
});
for (const path of [
  'on-hand',
  'transactions',
  'transfer-orders',
  'transfer-orders/TR-001',
  'transfer-orders/new',
  'InventJournalTableCount',
  'InventJournalTableMovement',
  'closing',
  'model-groups',
  'charge-groups',
  'products',
  'released-products',
  'storage-dimension-groups',
  'tracking-dimension-groups',
  'item-groups',
  'posting',
  'sites',
  'warehouses',
  'locations',
  'units-of-measure',
  'journal-names',
]) {
  test(`inventory screen: ${path}`, async ({ page }, info) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width: 1873, height: 837 });
    await page.goto('/inventory/' + path, { timeout: 60_000 });
    const main = page.locator('main');
    await expect(main).toBeVisible({ timeout: 60_000 });
    await expect(main.locator('h1').first()).toBeVisible({ timeout: 60_000 });
    await expect(main.getByText(/Unexpected Application Error|Something went wrong/i)).toHaveCount(
      0
    );
    await page.evaluate(() => document.fonts.ready);
    await main.screenshot({
      path: info.outputPath(path.replaceAll('/', '-') + '.png'),
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });
}
test('on-hand dimensions split the item total into warehouse quantities', async ({ page }) => {
  await page.goto('/inventory/on-hand');
  const main = page.locator('main');
  await expect(main.getByText('10.00', { exact: true }).first()).toBeVisible({ timeout: 60_000 });
  await main.getByRole('button', { name: 'Dimensions', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Warehouse', exact: true }).check();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await expect(main.getByText('4.00', { exact: true }).first()).toBeVisible();
  await expect(main.getByText('6.00', { exact: true }).first()).toBeVisible();
});

test('on-hand warehouse filter applies before item aggregation', async ({ page }) => {
  await page.goto('/inventory/on-hand');
  await page.getByRole('textbox', { name: 'Warehouse', exact: true }).fill('11');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page.locator('main').getByText('4.00', { exact: true }).first()).toBeVisible();
  await expect(page.locator('main').getByText('10.00', { exact: true })).toHaveCount(0);
});

test('transfer Ship sends one remaining-quantity request on rapid activation', async ({ page }) => {
  const posts: unknown[] = [];
  await page.route('**/InventTransferOrder/TR-001/ship', async (route) => {
    posts.push(route.request().postDataJSON());
    await new Promise((resolve) => setTimeout(resolve, 300));
    await route.fulfill({ json: order });
  });
  await page.goto('/inventory/transfer-orders/TR-001');
  const ship = page.locator('main').getByRole('button', { name: 'Ship', exact: true });
  await expect(ship).toBeEnabled({ timeout: 60_000 });
  await ship.evaluate((element: HTMLButtonElement) => {
    element.click();
    element.click();
  });
  await expect.poll(() => posts.length).toBe(1);
  expect(posts[0]).toMatchObject({ quantities: { '1': 10 } });
  await expect(ship).toBeEnabled();
  expect(posts).toHaveLength(1);
});

test('closing Reverse opens confirmation and Cancel sends no request', async ({ page }) => {
  let posts = 0;
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/cancel')) posts++;
  });
  await page.goto('/inventory/closing');
  await page.locator('main').getByText('CLOSE-001', { exact: true }).click();
  await page.locator('main').getByRole('button', { name: 'Reverse', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(posts).toBe(0);
});

test('transfer Header uses shared sections and preserves warehouse values', async ({
  page,
}, info) => {
  await page.goto('/inventory/transfer-orders/TR-001');
  await page.getByRole('tab', { name: 'Header', exact: true }).click();
  await expect(page.locator('main').getByText('TRANSIT', { exact: true })).toBeVisible();
  await page
    .locator('main')
    .screenshot({ path: info.outputPath('transfer-header.png'), animations: 'disabled' });
});

test('on-hand drill-down retains a hidden warehouse filter', async ({ page }) => {
  await page.goto('/inventory/on-hand');
  await page.getByRole('textbox', { name: 'Warehouse', exact: true }).fill('11');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await page.locator('main').getByText('4.00', { exact: true }).first().click();
  await page.locator('main').getByRole('button', { name: 'Transactions', exact: true }).click();
  await expect(page).toHaveURL(/inventoryFilters=/);
  const filters = JSON.parse(new URL(page.url()).searchParams.get('inventoryFilters')!);
  expect(filters).toEqual(
    expect.arrayContaining([expect.objectContaining({ field: 'warehouse', value: '11' })])
  );
  await expect(page.locator('main').getByText('TR-001', { exact: true })).toBeVisible();
});

test('counting Create lines sends one request and locks its selectors while saving', async ({
  page,
}) => {
  await page.route('http://localhost:33319/api/v1/InventJournal', (route) =>
    route.fulfill({
      json: {
        success: true,
        data: [
          {
            recId: 1,
            journalId: 'COUNT-001',
            journalNameId: 'COUNT',
            description: 'Count test',
            journalType: 2,
            numOfLines: 0,
            posted: false,
            countingFrozen: false,
            countingConfirmed: false,
            inventSiteId: '1',
            inventLocationId: '11',
            lines: [],
          },
        ],
      },
    })
  );
  let posts = 0;
  await page.route('**/InventJournal/COUNT-001/count/create-lines', async (route) => {
    posts++;
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.fulfill({ json: { success: true, data: { linesCreated: 1, problems: [] } } });
  });
  await page.goto('/inventory/InventJournalTableCount');
  await page.getByRole('row').filter({ hasText: 'Count test' }).getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Create lines: on-hand', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog
    .getByRole('button', { name: 'OK', exact: true })
    .evaluate((element: HTMLButtonElement) => {
      element.click();
      element.click();
    });
  await expect(dialog.getByRole('combobox', { name: 'Site', exact: true })).toBeDisabled();
  await expect(dialog).toHaveCount(0);
  expect(posts).toBe(1);
});

test('transfer Receive sends the shipped quantity still outstanding', async ({ page }) => {
  const shipped = {
    ...order,
    transferStatus: 1,
    lines: order.lines.map((line) => ({
      ...line,
      qtyShipped: 10,
      qtyRemainShip: 0,
      qtyReceived: 3,
      qtyRemainReceive: 7,
    })),
  };
  await page.route('http://localhost:33319/api/v1/InventTransferOrder/TR-001', (route) =>
    route.fulfill({ json: shipped })
  );
  let payload: unknown;
  await page.route('**/InventTransferOrder/TR-001/receive', async (route) => {
    payload = route.request().postDataJSON();
    await route.fulfill({ json: shipped });
  });
  await page.goto('/inventory/transfer-orders/TR-001');
  await page.locator('main').getByRole('button', { name: 'Receive', exact: true }).click();
  await expect.poll(() => payload).toMatchObject({ quantities: { '1': 7 } });
});

test('on-hand reference drawer and dimension variants', async ({ page }, info) => {
  await page.setViewportSize({ width: 1942, height: 884 });
  await page.goto('/inventory/on-hand');
  await page.getByRole('button', { name: 'Dimensions', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: 'Warehouse', exact: true })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Dimensions display' })).toBeVisible();
  await page.screenshot({
    path: info.outputPath('on-hand-dimensions-drawer.png'),
    animations: 'disabled',
  });
  await page.getByRole('checkbox', { name: 'Site', exact: true }).check();
  await page.getByRole('checkbox', { name: 'Warehouse', exact: true }).check();
  await page.getByRole('checkbox', { name: 'Location', exact: true }).check();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await expect(page.locator('main').getByText('4.00', { exact: true }).first()).toBeVisible();
  await page
    .locator('main')
    .screenshot({ path: info.outputPath('on-hand-dimensions-grid.png'), animations: 'disabled' });
  await page.evaluate(() => localStorage.setItem('i18nextLng', 'ar'));
  await page.reload();
  await expect(page.locator('main h1').first()).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page
    .locator('main')
    .screenshot({ path: info.outputPath('on-hand-arabic.png'), animations: 'disabled' });
});
