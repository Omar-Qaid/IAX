// Registers the master-data record previews (D365 hover cards) of every module.
// Each imported file calls registerRecordPreview(); add new modules here.
import '@modules/Shared/components/logistics/postalAddressRecordPreview';
import '@modules/finance/foundation/previews/foundationRecordPreviews';
import '@modules/finance/inventory/previews/inventoryRecordPreviews';
import '@modules/finance/accounts-payable/previews/accountsPayableRecordPreviews';
import '@modules/finance/accounts-receivable/previews/accountsReceivableRecordPreviews';
import '@modules/finance/general-ledger/previews/generalLedgerRecordPreviews';
import '@modules/organization/previews/organizationRecordPreviews';
import '@modules/administration/previews/administrationRecordPreviews';
