import type { TFunction } from 'i18next';
import type { DetailFieldConfig, DetailSectionConfig } from '@patterns/list-details/types';
import type { CustomerRecord } from '../api/customerQuickCreateApi';

export function customerCreditSection(t: TFunction, _record: CustomerRecord): DetailSectionConfig {
  const label = (key: string, fallback: string) => t(`customerCredit.${key}`, fallback);
  const unavailable = (
    name: string,
    fallback: string,
    sectionTitle?: string
  ): DetailFieldConfig => ({
    name,
    label: label(name, fallback),
    type: 'display',
    disabled: true,
    sectionTitle,
  });
  return {
    id: 'credit-and-collections',
    title: label('title', 'Credit and collections'),
    defaultExpanded: true,
    gridTemplateColumns: 'repeat(6, minmax(145px, 1fr))',
    columnGap: 2,
    groups: [
      {
        id: 'credit-general',
        title: label('general', 'General'),
        fields: [
          unavailable('creditRating', 'Credit rating'),
          {
            name: 'mandatoryCreditLimit',
            label: label('mandatoryCreditLimit', 'Mandatory credit limit'),
            type: 'boolean',
          },
          {
            name: 'unlimitedCreditLimit',
            label: label('unlimitedCreditLimit', 'Unlimited credit limit'),
            type: 'boolean',
            disabled: true,
          },
          {
            name: 'excludeFromCreditManagement',
            label: label('excludeFromCreditManagement', 'Exclude from credit management'),
            type: 'boolean',
            disabled: true,
          },
          unavailable('creditManagementGroup', 'Credit management group'),
        ],
      },
      {
        id: 'total-credit-limit',
        title: label('totalCreditLimit', 'Total credit limit'),
        fields: [
          {
            name: 'creditMax',
            label: label('creditMax', 'Credit limit (requires approval)'),
            type: 'number',
            formatValue: (value) =>
              Number(value ?? 0).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              }),
          },
          unavailable('creditLimitCustomerCurrency', "Credit limit in customer's currency"),
          unavailable('insuranceAndGuarantees', 'Insurance and guarantees'),
          unavailable('totalCreditLimitAmount', 'Total credit limit'),
          unavailable('creditLimitExpirationDate', 'Credit limit expiration date'),
          unavailable('creditLimitChangeDate', 'Credit limit change date'),
          unavailable('customerCreditGroup', 'Customer credit group'),
        ],
      },
      {
        id: 'credit-review',
        title: label('creditReview', 'Credit review'),
        fields: [
          unavailable('lastReviewDate', 'Last review date'),
          unavailable('nextScheduledReviewDate', 'Next scheduled review date'),
          unavailable(
            'eligibleCreditLimit',
            'Eligible credit limit',
            label('eligibleCreditLimit', 'Eligible credit limit')
          ),
          unavailable('eligibleCreditLimitCurrency', 'Eligible credit limit currency'),
          unavailable('eligibleCreditLimitChangeDate', 'Eligible credit limit change date'),
        ],
      },
      {
        id: 'credit-status',
        title: label('status', 'Status'),
        fields: [
          unavailable('accountStatus', 'Account status'),
          unavailable('accountStatusReason', 'Account status reason'),
          {
            name: 'withCollectionAgency',
            label: label('withCollectionAgency', 'With collection agency'),
            type: 'boolean',
            disabled: true,
          },
          {
            name: 'titleHeld',
            label: label('titleHeld', 'Title held'),
            type: 'boolean',
            disabled: true,
          },
          unavailable(
            'yearBusinessEstablished',
            'Year business established',
            label('risk', 'Risk')
          ),
          unavailable('customerSince', 'Customer since'),
          unavailable('creditNote', 'Note', label('notes', 'Notes')),
        ],
      },
      {
        id: 'credit-collections',
        title: label('collections', 'Collections'),
        fields: [
          {
            name: 'blocked',
            label: label('blocked', 'Confirmation, delivery and invoicing on hold'),
            type: 'select',
            options: [
              { value: '0', label: label('no', 'No') },
              { value: '1', label: label('invoice', 'Invoice') },
              { value: '2', label: label('all', 'All') },
            ],
          },
          unavailable('collectionsContact', 'Collections contact'),
          unavailable('defaultWriteOffReason', 'Default write-off reason'),
          {
            name: 'custExcludeInterestCharges',
            label: label('custExcludeInterestCharges', 'Exclude interest charges'),
            type: 'boolean',
          },
          {
            name: 'custExcludeCollectionFee',
            label: label('custExcludeCollectionFee', 'Exclude collection fees'),
            type: 'boolean',
          },
        ],
      },
      {
        id: 'credit-collection-letter',
        title: label('collectionLetter', 'Collection letter'),
        fields: [
          unavailable('collectionLetterDocument', 'Collection letter'),
          {
            name: 'collectionLetterCode',
            label: label('collectionLetterCode', 'Collection letter code'),
            type: 'display',
            disabled: true,
            formatValue: (value) => (value ? String(value) : label('none', 'None')),
          },
          unavailable('collectionLetterDate', 'Date'),
          unavailable('validCollectionLetterCode', 'Valid collection letter code'),
        ],
      },
    ],
  };
}
