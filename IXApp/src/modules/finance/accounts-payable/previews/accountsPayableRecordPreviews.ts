import { apiClient } from '@core/api/apiClient';
import { listRecordLoader, registerRecordPreview } from '@shared/components/record-preview';

/** Record preview entities (D365 hover cards) owned by Accounts payable. */
export const ACCOUNTS_PAYABLE_RECORD_PREVIEWS = { VENDOR: 'vendor' } as const;

interface VendorPreview {
  accountNum: string;
  name: string;
}

// No master route yet: the vendor pages are not built (AP is deferred), so the card has no link.
registerRecordPreview<VendorPreview>(ACCOUNTS_PAYABLE_RECORD_PREVIEWS.VENDOR, {
  load: listRecordLoader(
    async (signal) =>
      (await apiClient.get<{ data?: VendorPreview[] }>('/v1/Vendor', { signal })).data.data ?? [],
    (vendor) => vendor.accountNum
  ),
  fields: [
    {
      labelKey: 'fields.vendorAccount',
      defaultLabel: 'Vendor account',
      value: 'accountNum',
      lookup: true,
    },
    { labelKey: 'fields.name', defaultLabel: 'Name', value: 'name' },
  ],
});
