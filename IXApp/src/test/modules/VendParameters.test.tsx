import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@test/testUtils';
import { SetupPage } from '@patterns/setup/SetupPage';
import { apiClient } from '@core/api/apiClient';
import {
  vendorParametersApi,
  vendorParameterValues,
  VENDOR_PARAMETER_READ_ONLY_VALUES,
  type VendorParameters,
} from '@modules/finance/accounts-payable/parameters/api/vendorParametersApi';

vi.mock('@core/api/apiClient', () => ({
  apiClient: { get: vi.fn(), put: vi.fn() },
}));
afterEach(() => vi.clearAllMocks());

describe('Setup page tabs (D365 parameter forms)', () => {
  const renderTabs = () =>
    render(
      <SetupPage
        title="Accounts payable parameters"
        viewLabel="Standard view"
        optionsLabel="Options"
        saveLabel="Save"
        yesLabel="Yes"
        noLabel="No"
        emptyTabMessage="Not available"
        initialValues={{ postPackingSlip: true, checkInvoice: '0' }}
        onSave={vi.fn()}
        navigationItems={[
          { id: 'general', label: 'General', description: 'Set up vendor information' },
          { id: 'invoice', label: 'Invoice' },
          { id: 'settlement', label: 'Settlement' },
        ]}
        sections={[
          { id: 'g1', tab: 'general', title: 'Vendor', fields: [] },
          {
            id: 'g2',
            tab: 'general',
            title: 'Product receipt',
            fields: [
              { name: 'postPackingSlip', label: 'Post product receipt in ledger', type: 'boolean' },
            ],
          },
          {
            id: 'i1',
            tab: 'invoice',
            title: 'Invoice FastTab',
            fields: [
              { name: 'checkInvoice', label: 'Check the invoice number used', type: 'text' },
            ],
          },
        ]}
      />
    );

  it('shows only the FastTabs of the selected tab with its heading', () => {
    renderTabs();
    expect(screen.getByText('Set up vendor information')).toBeVisible();
    expect(screen.getByText('Product receipt')).toBeVisible();
    expect(screen.queryByText('Invoice FastTab')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Invoice' }));
    expect(screen.getByText('Invoice FastTab')).toBeVisible();
    expect(screen.queryByText('Product receipt')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Settlement' }));
    expect(screen.getByText('Not available')).toBeVisible();
  });
});

describe('Accounts payable parameters API', () => {
  const record = {
    recId: 3,
    key: 0,
    dataAreaId: 'hbmc',
    postPackingSlip: 1,
    mandatoryTaxGroup: 0,
  } as VendorParameters;

  it('reads and saves Post product receipt in ledger, and never sends read-only settings', async () => {
    expect(vendorParameterValues(record).postPackingSlip).toBe(true);
    vi.mocked(apiClient.put).mockResolvedValue({ data: { success: true, data: record } });
    await vendorParametersApi.save(record, {
      ...VENDOR_PARAMETER_READ_ONLY_VALUES,
      ...vendorParameterValues(record),
      postPackingSlip: false,
    });
    const payload = vi.mocked(apiClient.put).mock.calls[0][1] as Record<string, unknown>;
    expect(payload.postPackingSlip).toBe(0);
    for (const name of Object.keys(VENDOR_PARAMETER_READ_ONLY_VALUES))
      expect(payload).not.toHaveProperty(name);
  });
});
