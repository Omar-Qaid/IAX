import { GENERAL_LEDGER_ROUTE_PATHS } from '@modules/finance/general-ledger/routes/generalLedgerRoutePaths';
import { TAX_ROUTE_PATHS } from '@modules/finance/tax/routes/taxRoutePaths';
import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type {
  DetailFieldConfig,
  DetailValue,
  DetailValues,
  EnterpriseListDetailsConfig,
} from '@patterns/list-details/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { markupTableApi, type MarkupTableRecord } from '../api/markupTableApi';
import { taxItemGroupApi } from '@modules/finance/tax/api/taxItemGroupApi';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { ledgerJournalApiFor } from '@modules/finance/general-ledger/journal/api/ledgerJournalApi';
import { LEDGER_JOURNAL_AC_TYPE } from '@modules/finance/general-ledger/journal/ledgerJournalAccountType';

const emptyMarkup = (): MarkupTableRecord => ({
  id: `new-${crypto.randomUUID()}`,
  recId: 0,
  markupCode: '',
  txt: '',
  moduleType: 3,
  taxItemGroup: '',
  taxRateType: 0,
  taxWithholdItemGroup: 0,
  custType: 1,
  custPosting: 0,
  customerLedgerDimension: null,
  vendType: 0,
  vendPosting: 0,
  vendorLedgerDimension: null,
  maxAmount: 0,
  useInMatching: 0,
  includeIntoIntrastatInvoiceValue: 0,
  includeIntoIntrastatStatisticalValue: 0,
  isShipping: 0,
  refundable: 0,
  mcrProrate: 0,
  mcrBrokerContractFee: 0,
});
const text = (value: DetailValue): string => String(value ?? '');
const number = (value: DetailValue): number => Number(value) || 0;
const nullableNumber = (value: DetailValue): number | null =>
  value === '' || value == null ? null : Number(value);
/** A setting with no engine in the basic system: shown, never editable (the API refuses it too). */
const readOnlyBool = (name: string, label: string): DetailFieldConfig => ({
  name,
  label,
  type: 'boolean',
  disabled: true,
});
const option = (value: number, label: string) => ({ value: String(value), label });
const select = (
  name: string,
  label: string,
  options: { value: string; label: string }[]
): DetailFieldConfig => ({ name, label, type: 'select', options });

export function MarkupTablePage(): React.ReactElement {
  const { t } = useAppTranslation();
  const L = (key: string, fallback: string) => t(`chargesCodes.${key}`, fallback);
  const company = useCompanyStore((state) => state.currentCompany);
  // Ledger accounts (their ledger dimension), as the cash discount setup picks them.
  const accounts = useQuery({
    queryKey: ['charges-code-accounts', company],
    queryFn: ({ signal }) => ledgerJournalApiFor(0).offsets(signal),
  });
  const accountOptions = useMemo(
    () => [
      { value: '', label: '' },
      ...(accounts.data ?? [])
        .filter((account) => account.accountType === LEDGER_JOURNAL_AC_TYPE.Ledger)
        .map((account) => ({
          value: String(account.id),
          label: account.name ? `${account.code} - ${account.name}` : account.code,
        })),
    ],
    [accounts.data]
  );
  const itemTaxGroups = useQuery({
    queryKey: ['tax-item-groups'],
    queryFn: ({ signal }) => taxItemGroupApi.list(signal),
    staleTime: 300000,
  });
  const postingTypes = useMemo(
    () => [
      option(0, L('types.ledger', 'Ledger account')),
      option(1, L('types.custVend', 'Customer/Vendor')),
      option(2, L('types.item', 'Item')),
    ],
    // L only reads t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t]
  );
  const postingCategories = useMemo(
    () => [
      option(0, L('postings.none', 'None')),
      option(1, L('postings.salesCharge', 'Sales order charge')),
      option(2, L('postings.purchCharge', 'Purchase order charge')),
      option(3, L('postings.salesDiscount', 'Sales order discount')),
      option(4, L('postings.purchDiscount', 'Purchase order discount')),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t]
  );
  const config = useMemo<EnterpriseListDetailsConfig<MarkupTableRecord>>(
    () => ({
      recordTableName: 'MarkupTable',
      dataSource: {
        type: 'remote',
        key: 'markup-table',
        load: markupTableApi.list,
        create: markupTableApi.create,
        update: markupTableApi.update,
        delete: markupTableApi.delete,
      },
      createRecord: emptyMarkup,
      getPrimaryText: (record) => record.markupCode,
      getSecondaryText: (record) => record.txt,
      matchesSearch: (record, query) =>
        `${record.markupCode} ${record.txt} ${record.taxItemGroup}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      getValues: (record): DetailValues => ({
        moduleType: String(record.moduleType),
        taxItemGroup: record.taxItemGroup,
        taxRateType: record.taxRateType,
        taxWithholdItemGroup: record.taxWithholdItemGroup,
        custType: String(record.custType),
        custPosting: String(record.custPosting),
        customerLedgerDimension: record.customerLedgerDimension
          ? String(record.customerLedgerDimension)
          : '',
        vendType: String(record.vendType),
        vendPosting: String(record.vendPosting),
        vendorLedgerDimension: record.vendorLedgerDimension
          ? String(record.vendorLedgerDimension)
          : '',
        maxAmount: record.maxAmount,
        useInMatching: record.useInMatching === 1,
        includeIntoIntrastatInvoiceValue: record.includeIntoIntrastatInvoiceValue === 1,
        includeIntoIntrastatStatisticalValue: record.includeIntoIntrastatStatisticalValue === 1,
        isShipping: record.isShipping === 1,
        refundable: record.refundable === 1,
        mcrProrate: record.mcrProrate === 1,
        mcrBrokerContractFee: record.mcrBrokerContractFee === 1,
      }),
      setValues: (record, values) => ({
        ...record,
        moduleType: number(values.moduleType),
        taxItemGroup: text(values.taxItemGroup),
        taxRateType: number(values.taxRateType),
        taxWithholdItemGroup: number(values.taxWithholdItemGroup),
        custType: number(values.custType),
        custPosting: number(values.custPosting),
        customerLedgerDimension: nullableNumber(values.customerLedgerDimension),
        vendType: number(values.vendType),
        vendPosting: number(values.vendPosting),
        vendorLedgerDimension: nullableNumber(values.vendorLedgerDimension),
        maxAmount: number(values.maxAmount),
        useInMatching: values.useInMatching ? 1 : 0,
        includeIntoIntrastatInvoiceValue: values.includeIntoIntrastatInvoiceValue ? 1 : 0,
        includeIntoIntrastatStatisticalValue: values.includeIntoIntrastatStatisticalValue ? 1 : 0,
        isShipping: values.isShipping ? 1 : 0,
        refundable: values.refundable ? 1 : 0,
        mcrProrate: values.mcrProrate ? 1 : 0,
        mcrBrokerContractFee: values.mcrBrokerContractFee ? 1 : 0,
      }),
      headerFields: [
        {
          id: 'markupCode',
          label: L('code', 'Charges code'),
          getValue: (r) => r.markupCode,
          setValue: (r, value) => (r.recId ? r : { ...r, markupCode: String(value) }),
        },
        {
          id: 'txt',
          label: t('fields.description', 'Description'),
          getValue: (r) => r.txt,
          setValue: (r, value) => ({ ...r, txt: String(value) }),
        },
        {
          id: 'taxItemGroup',
          label: L('taxItemGroup', 'Item sales tax group'),
          type: 'select',
          masterRoute: TAX_ROUTE_PATHS.TAX_ITEM_GROUPS,
          options: (itemTaxGroups.data ?? []).map((x) => ({
            value: x.taxItemGroup,
            label: `${x.taxItemGroup} - ${x.name}`,
          })),
          getValue: (r) => r.taxItemGroup,
          setValue: (r, value) => ({ ...r, taxItemGroup: String(value) }),
        },
        {
          id: 'moduleType',
          label: L('module', 'Module'),
          type: 'select',
          options: [
            option(1, L('modules.inventory', 'Inventory')),
            option(2, L('modules.purchase', 'Purchase')),
            option(3, L('modules.sales', 'Sales')),
          ],
          getValue: (r) => String(r.moduleType),
          setValue: (r, value) => ({ ...r, moduleType: Number(value) }),
        },
        {
          id: 'mcrProrate',
          label: L('prorate', 'Prorate'),
          type: 'boolean',
          disabled: true,
          getValue: (r) => r.mcrProrate === 1,
          setValue: (r, value) => ({ ...r, mcrProrate: value ? 1 : 0 }),
        },
      ],
      sections: [
        {
          id: 'posting',
          title: L('posting', 'Posting'),
          defaultExpanded: true,
          columns: 3,
          groups: [
            {
              id: 'debit',
              title: L('debit', 'Debit'),
              fields: [
                select('custType', L('type', 'Type'), postingTypes),
                select('custPosting', L('posting', 'Posting'), postingCategories),
                {
                  name: 'customerLedgerDimension',
                  label: L('account', 'Account'),
                  type: 'select',
                  masterRoute: GENERAL_LEDGER_ROUTE_PATHS.MAIN_ACCOUNTS,
                  options: accountOptions,
                },
              ],
            },
            {
              id: 'matching',
              title: L('matching', 'Matching'),
              fields: [
                readOnlyBool('useInMatching', L('useInMatching', 'Use in matching')),
                {
                  name: 'maxAmount',
                  label: L('maxAmount', 'Maximum amount'),
                  type: 'number',
                  disabled: true,
                },
                readOnlyBool('mcrBrokerContractFee', L('brokerFee', 'Broker contract fee')),
              ],
            },
            {
              id: 'credit',
              title: L('credit', 'Credit'),
              fields: [
                select('vendType', L('type', 'Type'), postingTypes),
                select('vendPosting', L('posting', 'Posting'), postingCategories),
                {
                  name: 'vendorLedgerDimension',
                  label: L('account', 'Account'),
                  type: 'select',
                  masterRoute: GENERAL_LEDGER_ROUTE_PATHS.MAIN_ACCOUNTS,
                  options: accountOptions,
                },
              ],
            },
          ],
        },
        {
          id: 'foreignTrade',
          title: L('foreignTrade', 'Foreign trade'),
          defaultExpanded: true,
          columns: 2,
          groups: [
            {
              id: 'invoice',
              fields: [
                readOnlyBool(
                  'includeIntoIntrastatInvoiceValue',
                  L('intrastatInvoice', 'Intrastat invoice value')
                ),
              ],
            },
            {
              id: 'statistics',
              fields: [
                readOnlyBool(
                  'includeIntoIntrastatStatisticalValue',
                  L('intrastatStatistical', 'Intrastat statistical value')
                ),
              ],
            },
          ],
        },
        {
          id: 'commerce',
          title: L('commerce', 'Commerce'),
          defaultExpanded: false,
          columns: 3,
          groups: [
            {
              id: 'shipping',
              fields: [readOnlyBool('isShipping', L('shipping', 'Shipping charge'))],
            },
            { id: 'refund', fields: [readOnlyBool('refundable', L('refundable', 'Refundable'))] },
            {
              id: 'tax',
              fields: [
                {
                  name: 'taxRateType',
                  label: L('taxRateType', 'Tax rate type'),
                  type: 'number',
                  disabled: true,
                },
                {
                  name: 'taxWithholdItemGroup',
                  label: L('withholdingGroup', 'Withholding tax item group'),
                  type: 'number',
                  disabled: true,
                },
              ],
            },
          ],
        },
      ],
      commands: [
        { id: 'translations', label: L('translations', 'Translations'), disabled: true },
        { id: 'external-codes', label: L('externalCodes', 'External codes'), disabled: true },
      ],
      permissions: {
        view: PERMISSIONS.MARKUP_TABLE_VIEW,
        create: PERMISSIONS.MARKUP_TABLE_CREATE,
        edit: PERMISSIONS.MARKUP_TABLE_EDIT,
        delete: PERMISSIONS.MARKUP_TABLE_DELETE,
      },
      validate: (record) => ({
        ...(!record.markupCode.trim()
          ? { markupCode: t('validation.required', { field: L('code', 'Charges code') }) }
          : {}),
        ...(!record.txt.trim()
          ? { txt: t('validation.required', { field: t('fields.description', 'Description') }) }
          : {}),
        ...(!record.taxItemGroup.trim()
          ? {
              taxItemGroup: t('validation.required', {
                field: L('taxItemGroup', 'Item sales tax group'),
              }),
            }
          : {}),
      }),
      advancedFilter: {
        fieldLabel: L('code', 'Charges code'),
        getValue: (r) => r.markupCode,
        matches: (r, value) =>
          `${r.markupCode} ${r.txt}`.toLowerCase().includes(value.trim().toLowerCase()),
      },
      presentation: { mode: 'list', listWidth: 258, listResizable: true },
    }),
    // L only reads t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [accountOptions, itemTaxGroups.data, postingCategories, postingTypes, t]
  );

  return (
    <ListDetailsPage variant="enterprise" title={L('title', 'Charges codes')} config={config} />
  );
}
