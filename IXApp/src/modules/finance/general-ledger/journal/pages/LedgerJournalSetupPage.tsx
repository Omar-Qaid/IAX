import { ROUTE_PATHS } from '@app/routes/routePaths';
import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type {
  DetailSectionConfig,
  DetailValues,
  EnterpriseListDetailsConfig,
} from '@patterns/list-details/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../routes/generalLedgerRoutePaths';
import { currencyApi } from '@modules/finance/foundation/currency/api/currencyApi';
import { FOUNDATION_ROUTE_PATHS } from '@modules/finance/foundation/routes/foundationRoutePaths';
import { ledgerJournalApiFor } from '../api/ledgerJournalApi';
import { ledgerJournalNameApi, type LedgerJournalNameRecord } from '../api/ledgerJournalNameApi';
import { LEDGER_JOURNAL_AC_TYPE } from '../ledgerJournalAccountType';
import { taxParametersApi } from '@modules/finance/tax/api/taxParametersApi';

/** LedgerJournalType values the API accepts (D365 numbering). */
const JOURNAL_TYPES = [
  { value: '0', key: 'daily', label: 'Daily' },
  { value: '2', key: 'purchaseLedger', label: 'Vendor invoice recording' },
  { value: '3', key: 'approval', label: 'Invoice approval' },
  { value: '4', key: 'payment', label: 'Vendor disbursement' },
  { value: '7', key: 'custPayment', label: 'Customer payment' },
  { value: '10', key: 'vendInvoiceRegister', label: 'Invoice register' },
] as const;

/** LedgerJournalACType values offered for the default offset account. */
const ACCOUNT_TYPES = [
  { value: '0', key: 'ledger', label: 'Ledger' },
  { value: '1', key: 'customer', label: 'Customer' },
  { value: '2', key: 'vendor', label: 'Vendor' },
  { value: String(LEDGER_JOURNAL_AC_TYPE.Bank), key: 'bank', label: 'Bank' },
] as const;

/** Same section grid as the customer details form: five fluid columns of titled groups. */
const SECTION_COLUMNS = 'repeat(5, minmax(150px, 1fr))';

const yes = (value: number) => value === 1;
const noYes = (value: unknown) => (value === true ? 1 : 0);

const emptyRecord = (): LedgerJournalNameRecord => ({
  id: `new-${crypto.randomUUID()}`,
  recId: 0,
  journalName: '',
  name: '',
  journalType: 0,
  numberSequenceTable: 0,
  newVoucher: 1,
  voucherAllocatedAtPosting: 0,
  detailSummary: 0,
  defaultDimension: 0,
  offsetLedgerDimension: 0,
  offsetAccountType: 0,
  fixedOffsetAccount: 0,
  currencyCode: '',
  fixedExchRate: 0,
  workflowApproval: 0,
  ledgerJournalInclTax: 0,
  isAdvancedPayment: 0,
  approveActive: 0,
  approveGroupId: '',
  ledgerJournalFeePosting: 0,
  taxHideAmountFields: 0,
});

/** D365 General ledger > Journal setup > Journal names, in the customer details form style. */
export function LedgerJournalSetupPage(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  return <CompanyJournalSetup key={company} company={company} />;
}

function CompanyJournalSetup({ company }: { company: string }): React.ReactElement {
  const { t } = useAppTranslation();
  const numberSequences = useQuery({
    queryKey: ['ledger-journal-setup', company, 'number-sequences'],
    queryFn: ({ signal }) => ledgerJournalNameApi.numberSequences(signal),
  });
  const currencies = useQuery({
    queryKey: ['ledger-journal-setup', company, 'currencies'],
    queryFn: ({ signal }) => currencyApi.list(signal),
  });
  // D365 TaxParameters.JournalInclTax: the default for a new journal name.
  const taxParameters = useQuery({
    queryKey: ['tax', 'parameters', company, 'journal-default'],
    queryFn: ({ signal }) => taxParametersApi.get(signal),
  });
  const journalInclTax = taxParameters.data?.journalInclTax === 1 ? 1 : 0;
  const offsets = useQuery({
    queryKey: ['ledger-journal-setup', company, 'offset-accounts'],
    queryFn: ({ signal }) => ledgerJournalApiFor(0).offsets(signal),
  });

  const config = useMemo<EnterpriseListDetailsConfig<LedgerJournalNameRecord>>(() => {
    const label = (key: string, fallback: string) =>
      t(`ledgerJournalSetup.fields.${key}`, fallback);
    const heading = (key: string, fallback: string) =>
      t(`ledgerJournalSetup.groups.${key}`, fallback);

    const sections = ({ record }: { record: LedgerJournalNameRecord }): DetailSectionConfig[] => [
      {
        id: 'general',
        title: t('common.general', 'General'),
        gridTemplateColumns: SECTION_COLUMNS,
        groups: [
          {
            id: 'journalName',
            title: heading('journalName', 'Journal name'),
            fields: [
              // The identifier is fixed once created (the API rejects a rename), as the account is on a customer.
              {
                name: 'journalName',
                label: label('name', 'Name'),
                type: record.recId > 0 ? 'display' : 'text',
              },
              { name: 'name', label: label('description', 'Description') },
              {
                name: 'journalType',
                label: label('journalType', 'Journal type'),
                type: 'select',
                options: JOURNAL_TYPES.map((x) => ({
                  value: x.value,
                  label: t(`ledgerJournalSetup.journalTypes.${x.key}`, x.label),
                })),
              },
              {
                name: 'isAdvancedPayment',
                label: label('advancedPayment', 'Advanced payment'),
                type: 'boolean',
              },
            ],
          },
          {
            id: 'approval',
            title: heading('approval', 'Approval'),
            fields: [
              // Approval groups (user groups) are not supported: read-only, and posting refuses Active.
              {
                name: 'approveActive',
                label: label('approveActive', 'Active'),
                type: 'boolean',
                disabled: true,
              },
              { name: 'approveGroupId', label: label('approve', 'Approve'), disabled: true },
              {
                name: 'workflowApproval',
                label: label('workflowApproval', 'Approval workflow'),
                type: 'boolean',
              },
            ],
          },
          {
            id: 'voucherNumber',
            title: heading('voucherNumber', 'Voucher number'),
            fields: [
              {
                name: 'numberSequenceTable',
                label: label('voucherSeries', 'Voucher series'),
                type: 'select',
                masterRoute: GENERAL_LEDGER_ROUTE_PATHS.NUMBER_SEQUENCES,
                options: [
                  { value: '0', label: '' },
                  ...(numberSequences.data ?? []).map((x) => ({
                    value: String(x.recId),
                    label: x.numberSequence,
                  })),
                ],
              },
              {
                name: 'newVoucher',
                label: label('newVoucher', 'New voucher'),
                type: 'select',
                options: [
                  {
                    value: '0',
                    label: t('ledgerJournalSetup.newVoucher.one', 'One voucher number only'),
                  },
                  {
                    value: '1',
                    label: t('ledgerJournalSetup.newVoucher.balance', 'In connection with balance'),
                  },
                ],
              },
              {
                name: 'voucherAllocatedAtPosting',
                label: label('voucherAllocatedAtPosting', 'Number allocation at posting'),
                type: 'boolean',
              },
            ],
          },
          {
            id: 'offsetAccountProposal',
            title: heading('offsetAccountProposal', 'Offset account proposal'),
            fields: [
              {
                name: 'offsetAccountType',
                label: label('accountType', 'Account type'),
                type: 'select',
                options: ACCOUNT_TYPES.map((x) => ({
                  value: x.value,
                  label: t(`ledgerJournalSetup.accountTypes.${x.key}`, x.label),
                })),
              },
              {
                name: 'offsetLedgerDimension',
                label: label('offsetAccount', 'Offset account'),
                type: 'select',
                masterRoute: ROUTE_PATHS.GENERAL_LEDGER.MAIN_ACCOUNTS,
                options: [
                  { value: '0', label: '' },
                  ...(offsets.data ?? []).map((x) => ({
                    value: String(x.id),
                    label: x.name ? `${x.code} - ${x.name}` : x.code,
                  })),
                ],
              },
              {
                name: 'fixedOffsetAccount',
                label: label('fixedOffsetAccount', 'Fixed offset account'),
                type: 'boolean',
              },
            ],
          },
          {
            id: 'posting',
            title: heading('posting', 'Posting'),
            fields: [
              {
                name: 'detailSummary',
                label: label('detailLevel', 'Detail level'),
                type: 'select',
                options: [
                  { value: '0', label: t('ledgerJournalSetup.detailLevel.details', 'Details') },
                  { value: '1', label: t('ledgerJournalSetup.detailLevel.summary', 'Summary') },
                ],
              },
              {
                name: 'ledgerJournalFeePosting',
                label: label('feesPosting', 'Fees posting'),
                type: 'select',
                options: [
                  {
                    value: '0',
                    label: t('ledgerJournalSetup.feePosting.keep', 'Keep fees in journal'),
                  },
                  { value: '1', label: t('ledgerJournalSetup.feePosting.post', 'Post fees') },
                ],
              },
            ],
          },
          {
            id: 'currency',
            title: heading('currency', 'Currency'),
            fields: [
              {
                name: 'currencyCode',
                label: label('currency', 'Currency'),
                type: 'select',
                masterRoute: FOUNDATION_ROUTE_PATHS.CURRENCIES,
                options: [
                  { value: '', label: '' },
                  ...(currencies.data ?? []).map((x) => ({
                    value: x.currencyCode,
                    label: x.currencyCode,
                  })),
                ],
              },
              { name: 'fixedExchRate', label: label('fixedRate', 'Fixed rate'), type: 'boolean' },
            ],
          },
          {
            id: 'salesTax',
            title: heading('salesTax', 'Sales tax'),
            fields: [
              {
                name: 'ledgerJournalInclTax',
                label: label('amountsIncludeSalesTax', 'Amounts include sales tax'),
                type: 'boolean',
              },
              {
                name: 'taxHideAmountFields',
                label: label('hideSalesTaxFields', 'Hide sales tax fields in journal entry forms'),
                type: 'boolean',
              },
            ],
          },
        ],
      },
      {
        id: 'financialDimensions',
        title: heading('financialDimensions', 'Financial dimensions'),
        gridTemplateColumns: SECTION_COLUMNS,
        defaultExpanded: false,
        groups: [
          {
            id: 'defaultDimensions',
            title: heading('defaultFinancialDimensions', 'Default financial dimensions'),
            fields: [
              {
                name: 'defaultDimension',
                label: label('defaultDimension', 'Default dimension set'),
                type: 'display',
                formatValue: (value) =>
                  Number(value) > 0
                    ? String(value)
                    : t('ledgerJournalSetup.noDefault', 'No default'),
              },
            ],
          },
        ],
      },
    ];

    return {
      recordTableName: 'LedgerJournalName',
      dataSource: {
        type: 'remote',
        key: `ledger-journal-names-${company}`,
        load: ledgerJournalNameApi.list,
        create: ledgerJournalNameApi.create,
        update: ledgerJournalNameApi.update,
        delete: ledgerJournalNameApi.delete,
      },
      createRecord: () => ({ ...emptyRecord(), ledgerJournalInclTax: journalInclTax }),
      getPrimaryText: (x) => x.journalName,
      getSecondaryText: (x) => x.name,
      matchesSearch: (x, query) =>
        `${x.journalName} ${x.name}`.toLowerCase().includes(query.toLowerCase()),
      getValues: (x): DetailValues => ({
        journalName: x.journalName,
        name: x.name,
        journalType: String(x.journalType),
        workflowApproval: yes(x.workflowApproval),
        numberSequenceTable: String(x.numberSequenceTable),
        newVoucher: String(x.newVoucher),
        voucherAllocatedAtPosting: yes(x.voucherAllocatedAtPosting),
        fixedOffsetAccount: yes(x.fixedOffsetAccount),
        offsetAccountType: String(x.offsetAccountType),
        offsetLedgerDimension: String(x.offsetLedgerDimension),
        detailSummary: String(x.detailSummary),
        fixedExchRate: yes(x.fixedExchRate),
        currencyCode: x.currencyCode,
        ledgerJournalInclTax: yes(x.ledgerJournalInclTax),
        defaultDimension: x.defaultDimension,
        isAdvancedPayment: yes(x.isAdvancedPayment),
        approveActive: yes(x.approveActive),
        approveGroupId: x.approveGroupId,
        ledgerJournalFeePosting: String(x.ledgerJournalFeePosting),
        taxHideAmountFields: yes(x.taxHideAmountFields),
      }),
      setValues: (x, values) => {
        const offsetAccountType = Number(values.offsetAccountType) || 0;
        return {
          ...x,
          // An existing journal name keeps its identifier.
          journalName: x.recId > 0 ? x.journalName : String(values.journalName ?? ''),
          name: String(values.name ?? ''),
          journalType: Number(values.journalType) || 0,
          workflowApproval: noYes(values.workflowApproval),
          numberSequenceTable: Number(values.numberSequenceTable) || 0,
          newVoucher: Number(values.newVoucher) || 0,
          voucherAllocatedAtPosting: noYes(values.voucherAllocatedAtPosting),
          fixedOffsetAccount: noYes(values.fixedOffsetAccount),
          offsetAccountType,
          // An account chosen for one account type does not carry over when the type changes.
          offsetLedgerDimension:
            offsetAccountType === x.offsetAccountType
              ? Number(values.offsetLedgerDimension) || 0
              : 0,
          detailSummary: Number(values.detailSummary) || 0,
          fixedExchRate: noYes(values.fixedExchRate),
          currencyCode: String(values.currencyCode ?? ''),
          ledgerJournalInclTax: noYes(values.ledgerJournalInclTax),
          isAdvancedPayment: noYes(values.isAdvancedPayment),
          approveActive: noYes(values.approveActive),
          approveGroupId: String(values.approveGroupId ?? ''),
          ledgerJournalFeePosting: Number(values.ledgerJournalFeePosting) || 0,
          taxHideAmountFields: noYes(values.taxHideAmountFields),
        };
      },
      // Compact record header, as on the customer form: "Name : Description".
      headerFields: [
        {
          id: 'summary',
          label: t('ledgerJournalSetup.title', 'Journal names'),
          type: 'display',
          getValue: (x) => (x.journalName ? `${x.journalName} : ${x.name}` : ''),
          setValue: (x) => x,
        },
      ],
      sections,
      permissions: {
        view: PERMISSIONS.LEDGER_JOURNAL_VIEW,
        create: PERMISSIONS.LEDGER_JOURNAL_CREATE,
        edit: PERMISSIONS.LEDGER_JOURNAL_EDIT,
        delete: PERMISSIONS.LEDGER_JOURNAL_DELETE,
      },
      validate: (x) => ({
        ...(!x.journalName.trim()
          ? { journalName: t('validation.required', { field: label('name', 'Name') }) }
          : {}),
        ...(!x.name.trim()
          ? { name: t('validation.required', { field: label('description', 'Description') }) }
          : {}),
        ...(x.numberSequenceTable <= 0
          ? {
              numberSequenceTable: t('validation.required', {
                field: label('voucherSeries', 'Voucher series'),
              }),
            }
          : {}),
        ...(x.fixedOffsetAccount === 1 && x.offsetLedgerDimension <= 0
          ? {
              offsetLedgerDimension: t(
                'ledgerJournalSetup.validation.fixedOffsetNeedsAccount',
                'A fixed offset account needs an offset account.'
              ),
            }
          : {}),
        ...(x.fixedExchRate === 1 && !x.currencyCode.trim()
          ? {
              currencyCode: t(
                'ledgerJournalSetup.validation.fixedRateNeedsCurrency',
                'A fixed exchange rate needs a currency.'
              ),
            }
          : {}),
      }),
      showInformation: true,
      // Same list and header presentation as the customer details form.
      presentation: {
        mode: 'list',
        listWidth: 232,
        listMinWidth: 200,
        listMaxWidth: 360,
        listResizable: true,
        compactRecordHeader: true,
        recordHeaderMinHeight: 42,
      },
    };
  }, [company, currencies.data, numberSequences.data, offsets.data, t, journalInclTax]);

  return (
    <ListDetailsPage
      variant="enterprise"
      title={t('ledgerJournalSetup.title', 'Journal names')}
      config={config}
    />
  );
}
