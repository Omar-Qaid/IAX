import React from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@test/testUtils';
import { queryClient } from '@core/api/queryClient';
import { CustParametersPage } from '@modules/finance/accounts-receivable/setup/pages/CustParametersPage';
import { customerParametersApi } from '@modules/finance/accounts-receivable/setup/api/customerParametersApi';
import { salesParametersApi } from '@modules/finance/accounts-receivable/setup/api/salesParametersApi';
const permission = vi.hoisted(() => ({ edit: false }));
vi.mock('@core/auth/useAuth', () => ({
  useAuth: () => ({ hasPermission: () => permission.edit }),
}));
vi.mock(
  '@modules/finance/accounts-receivable/setup/api/customerParametersApi',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('@modules/finance/accounts-receivable/setup/api/customerParametersApi')
    >()),
    customerParametersApi: { get: vi.fn(), save: vi.fn() },
  })
);
vi.mock('@modules/finance/accounts-receivable/setup/api/salesParametersApi', () => ({
  salesParametersApi: { get: vi.fn(), savePriceDateType: vi.fn() },
}));
const record = {
  recId: 4,
  key: 0,
  dataAreaId: 'USMF',
  rowVersion: 'AQ==',
  recVersion: 1,
  postingProfile: 'GEN',
  minRefund: 5,
  mandatoryTaxGroup: 1,
  postPackingSlip: 1,
};
beforeEach(() => {
  queryClient.clear();
  vi.clearAllMocks();
  permission.edit = false;
  vi.mocked(customerParametersApi.get).mockResolvedValue(record);
  vi.mocked(salesParametersApi.get).mockResolvedValue(null);
});
it('allows viewing persisted settings without granting edit permission', async () => {
  render(<CustParametersPage />);
  expect(
    await screen.findByText('Set up requirements for sales order approval and customer information')
  ).toBeVisible();
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  expect(screen.getByRole('alert')).toHaveTextContent('do not have permission');
  expect(customerParametersApi.save).not.toHaveBeenCalled();
});
it('shows the D365 tabs and the General FastTabs from the screenshot', async () => {
  render(<CustParametersPage />);
  expect(await screen.findByText('Sales default values')).toBeVisible();
  for (const section of ['Customer', 'Sales setup', 'Sales quotations'])
    expect(screen.getAllByText(section).length).toBeGreaterThan(0);
  for (const tab of [
    'Updates',
    'Ledger and sales tax',
    'Credit management',
    'Prices',
    'Warehouse management',
  ])
    expect(screen.getByRole('button', { name: tab })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Updates' }));
  expect(await screen.findByText('Post packing slip in ledger')).toBeVisible();
  expect(screen.queryByText('Sales default values')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Credit management' }));
  expect(await screen.findByText(/Credit limit management page/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Project' }));
  expect(
    await screen.findByText('These settings are not available in this system yet.')
  ).toBeVisible();
});
it('saves customer parameters and creates the sales parameters row for a new date type', async () => {
  permission.edit = true;
  vi.mocked(customerParametersApi.save).mockResolvedValue({ ...record, recVersion: 2 });
  vi.mocked(salesParametersApi.savePriceDateType).mockResolvedValue({
    recId: 9,
    dataAreaId: 'USMF',
    salesType: 3,
    priceDateType: 1,
  });
  render(<CustParametersPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Prices' }));
  const dateType = await screen.findByLabelText('Date type');
  fireEvent.mouseDown(dateType);
  fireEvent.click(await screen.findByRole('option', { name: 'Delivery date' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() =>
    expect(salesParametersApi.savePriceDateType).toHaveBeenCalledWith('USMF', null, 1)
  );
  const values = vi.mocked(customerParametersApi.save).mock.calls[0][1];
  expect(values).toMatchObject({ postingProfile: 'GEN', minRefund: 5, postPackingSlip: true });
});
