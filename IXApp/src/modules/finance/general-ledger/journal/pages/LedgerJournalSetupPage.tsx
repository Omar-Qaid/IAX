import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { DetailValues, EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { ENTERPRISE_LIST_DETAILS_DEFAULTS } from '@patterns/list-details/defaults';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { sysNumberSequenceApi } from '@modules/administration/api/sysNumberSequenceApi';
import { currencyApi } from '@modules/finance/foundation/currency/api/currencyApi';
import { ledgerJournalApiFor } from '../api/ledgerJournalApi';
import { ledgerJournalNameApi, type LedgerJournalNameRecord } from '../api/ledgerJournalNameApi';
import { ADMINISTRATION_ROUTE_PATHS } from '@modules/administration/routes/administrationRoutePaths';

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
  { value: '5', key: 'bank', label: 'Bank' },
] as const;

/** D365 Journal names lays its General fields out as five fixed-width columns. */
const FIELD_WIDTH = 205;
const COLUMN_WIDTH = 253;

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

/** D365 General ledger > Journal setup > Journal names. */
export function LedgerJournalSetupPage(): React.ReactElement {
  const { t } = useAppTranslation();
  const numberSequences = useQuery({
    queryKey: ['ledger-journal-setup', 'number-sequences'],
    queryFn: ({ signal }) => sysNumberSequenceApi.list(signal),
  });
  const currencies = useQuery({
    queryKey: ['ledger-journal-setup', 'currencies'],
    queryFn: ({ signal }) => currencyApi.list(signal),
  });
  const offsets = useQuery({
    queryKey: ['ledger-journal-setup', 'offset-accounts'],
    queryFn: ({ signal }) => ledgerJournalApiFor(0).offsets(signal),
  });

  const config = useMemo<EnterpriseListDetailsConfig<LedgerJournalNameRecord>>(() => {
    const label = (key: string, fallback: string) => t(`ledgerJournalSetup.fields.${key}`, fallback);
    const heading = (key: string, fallback: string) => t(`ledgerJournalSetup.groups.${key}`, fallback);
    return {
      recordTableName: 'LedgerJournalName',
      dataSource: {
        type: 'remote',
        key: 'ledger-journal-names',
        load: ledgerJournalNameApi.list,
        create: ledgerJournalNameApi.create,
        update: ledgerJournalNameApi.update,
        delete: ledgerJournalNameApi.delete,
      },
      createRecord: emptyRecord,
      getPrimaryText: (x) => x.journalName,
      getSecondaryText: (x) => x.name,
      matchesSearch: (x, query) =>
        `${x.journalName} ${x.name}`.toLowerCase().includes(query.toLowerCase()),
      getValues: (x): DetailValues => ({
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
          journalType: Number(values.journalType) || 0,
          workflowApproval: noYes(values.workflowApproval),
          numberSequenceTable: Number(values.numberSequenceTable) || 0,
          newVoucher: Number(values.newVoucher) || 0,
          voucherAllocatedAtPosting: noYes(values.voucherAllocatedAtPosting),
          fixedOffsetAccount: noYes(values.fixedOffsetAccount),
          offsetAccountType,
          // An account chosen for one account type does not carry over when the type changes.
          offsetLedgerDimension:
            offsetAccountType === x.offsetAccountType ? Number(values.offsetLedgerDimension) || 0 : 0,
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
      headerFields: [
        {
          id: 'journalName',
          label: label('name', 'Name'),
          width: 97,
          getValue: (x) => x.journalName,
          setValue: (x, value) => ({ ...x, journalName: String(value) }),
        },
        {
          id: 'name',
          label: label('description', 'Description'),
          width: 205,
          getValue: (x) => x.name,
          setValue: (x, value) => ({ ...x, name: String(value) }),
        },
      ],
      sections: [
        {
          id: 'general',
          title: t('common.general', 'General'),
          defaultExpanded: true,
          columns: 5,
          gridTemplateColumns: `repeat(5, ${COLUMN_WIDTH}px)`,
          columnGap: 0,
          // One group per column, so every column starts at the top; the uppercase
          // sub-headings D365 shows inside a column are the fields' section titles.
          groups: [
            {
              id: 'column1',
              column: 1,
              fields: [
                {
                  name: 'journalType',
                  label: label('journalType', 'Journal type'),
                  type: 'select',
                  width: FIELD_WIDTH,
                  options: JOURNAL_TYPES.map((x) => ({
                    value: x.value,
                    label: t(`ledgerJournalSetup.journalTypes.${x.key}`, x.label),
                  })),
                },
                {
                  name: 'isAdvancedPayment',
                  label: label('advancedPayment', 'Advanced payment'),
                  type: 'boolean',
                  width: FIELD_WIDTH,
                },
                {
                  name: 'approveActive',
                  sectionTitle: heading('approval', 'Approval'),
                  label: label('approveActive', 'Active'),
                  type: 'boolean',
                  width: FIELD_WIDTH,
                },
                {
                  name: 'approveGroupId',
                  label: label('approve', 'Approve'),
                  type: 'text',
                  width: FIELD_WIDTH,
                },
              ],
            },
            {
              id: 'column2',
              column: 2,
              fields: [
                {
                  name: 'workflowApproval',
                  sectionTitle: heading('approvalWorkflow', 'Approval workflow'),
                  label: label('workflowApproval', 'Approval workflow'),
                  type: 'boolean',
                  width: FIELD_WIDTH,
                },
                {
                  name: 'numberSequenceTable',
                  sectionTitle: heading('voucherNumber', 'Voucher number'),
                  label: label('voucherSeries', 'Voucher series'),
                  masterRoute: ADMINISTRATION_ROUTE_PATHS.NUMBER_SEQUENCES,
                  type: 'select',
                  width: FIELD_WIDTH,
                  linkStyle: true,
                  options: [
                    { value: '0', label: '' },
                    ...(numberSequences.data ?? []).map((x) => ({
                      value: String(x.recId),
                      label: x.numberSequence,
                    })),
                  ],
                },
              ],
            },
            {
              id: 'column3',
              column: 3,
              fields: [
                {
                  name: 'newVoucher',
                  label: label('newVoucher', 'New voucher'),
                  type: 'select',
                  width: FIELD_WIDTH,
                  options: [
                    {
                      value: '0',
                      label: t('ledgerJournalSetup.newVoucher.one', 'One voucher number only'),
                    },
                    {
                      value: '1',
                      label: t(
                        'ledgerJournalSetup.newVoucher.balance',
                        'In connection with balance'
                      ),
                    },
                  ],
                },
                {
                  name: 'voucherAllocatedAtPosting',
                  label: label('voucherAllocatedAtPosting', 'Number allocation at posting'),
                  type: 'boolean',
                  width: FIELD_WIDTH,
                },
                {
                  name: 'fixedOffsetAccount',
                  sectionTitle: heading('offsetAccountProposal', 'Offset account proposal'),
                  label: label('fixedOffsetAccount', 'Fixed offset account'),
                  type: 'boolean',
                  width: FIELD_WIDTH,
                },
              ],
            },
            {
              id: 'column4',
              column: 4,
              fields: [
                {
                  name: 'offsetAccountType',
                  label: label('accountType', 'Account type'),
                  type: 'select',
                  width: FIELD_WIDTH,
                  options: ACCOUNT_TYPES.map((x) => ({
                    value: x.value,
                    label: t(`ledgerJournalSetup.accountTypes.${x.key}`, x.label),
                  })),
                },
                {
                  name: 'offsetLedgerDimension',
                  label: label('offsetAccount', 'Offset account'),
                  type: 'select',
                  width: FIELD_WIDTH,
                  options: [
                    { value: '0', label: '' },
                    ...(offsets.data ?? []).map((x) => ({
                      value: String(x.id),
                      label: x.name ? `${x.code} - ${x.name}` : x.code,
                    })),
                  ],
                },
                {
                  name: 'detailSummary',
                  sectionTitle: heading('posting', 'Posting'),
                  label: label('detailLevel', 'Detail level'),
                  type: 'select',
                  width: FIELD_WIDTH,
                  options: [
                    { value: '0', label: t('ledgerJournalSetup.detailLevel.details', 'Details') },
                    { value: '1', label: t('ledgerJournalSetup.detailLevel.summary', 'Summary') },
                  ],
                },
                {
                  name: 'ledgerJournalFeePosting',
                  label: label('feesPosting', 'Fees posting'),
                  type: 'select',
                  width: FIELD_WIDTH,
                  options: [
                    { value: '0', label: t('ledgerJournalSetup.feePosting.keep', 'Keep fees in journal') },
                    { value: '1', label: t('ledgerJournalSetup.feePosting.post', 'Post fees') },
                  ],
                },
              ],
            },
            {
              id: 'column5',
              column: 5,
              fields: [
                {
                  name: 'fixedExchRate',
                  sectionTitle: heading('currency', 'Currency'),
                  label: label('fixedRate', 'Fixed rate'),
                  type: 'boolean',
                  width: FIELD_WIDTH,
                },
                {
                  name: 'currencyCode',
                  label: label('currency', 'Currency'),
                  type: 'select',
                  width: FIELD_WIDTH,
                  options: [
                    { value: '', label: '' },
                    ...(currencies.data ?? []).map((x) => ({
                      value: x.currencyCode,
                      label: x.currencyCode,
                    })),
                  ],
                },
                {
                  name: 'ledgerJournalInclTax',
                  sectionTitle: heading('salesTax', 'Sales tax'),
                  label: label('amountsIncludeSalesTax', 'Amounts include sales tax'),
                  type: 'boolean',
                  width: FIELD_WIDTH,
                },
                {
                  name: 'taxHideAmountFields',
                  label: label('hideSalesTaxFields', 'Hide sales tax fields in journal entry forms'),
                  type: 'boolean',
                  width: FIELD_WIDTH,
                },
              ],
            },
          ],
        },
        {
          id: 'financialDimensions',
          title: heading('financialDimensions', 'Financial dimensions'),
          defaultExpanded: false,
          columns: 1,
          groups: [
            {
              id: 'defaultDimensions',
              fields: [
                {
                  name: 'defaultDimension',
                  sectionTitle: heading('defaultFinancialDimensions', 'Default financial dimensions'),
                  label: label('defaultDimension', 'Default dimension set'),
                  type: 'display',
                  width: FIELD_WIDTH,
                  formatValue: (value) =>
                    Number(value) > 0
                      ? String(value)
                      : t('ledgerJournalSetup.noDefault', 'No default'),
                },
              ],
            },
          ],
        },
      ],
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
      // The pattern's standard setup list: name as the primary line, description below it.
      // The pattern's standard setup list: name as the primary line, description below it.
      presentation: {
        mode: 'list',
        listWidth: ENTERPRISE_LIST_DETAILS_DEFAULTS.listWidth,
        listResizable: ENTERPRISE_LIST_DETAILS_DEFAULTS.listResizable,
        headerMaxWidth: 340,
      },
    };
  }, [currencies.data, numberSequences.data, offsets.data, t]);

  return (
    <ListDetailsPage
      variant="enterprise"
      title={t('ledgerJournalSetup.title', 'Journal names')}
      config={config}
    />
  );
}
