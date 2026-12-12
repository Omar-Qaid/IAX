import type { TFunction } from 'i18next';
import type { SetupSectionConfig, SetupValues } from '@patterns/setup/types';
import type { TaxParameters } from '../api/taxParametersApi';

type Translate = TFunction;
type SetupField = SetupSectionConfig['fields'][number];

const flags = [
  'checkIntersection',
  'journalInclTax',
  'conditionalTax',
  'cashDiscOnInvoice',
  'delayTaxCalculation',
  'taxOnOverpayment',
  'mandatoryTaxDirection',
] as const;
const choices = [
  'taxCalculationDateType',
  'calculatePrinciple',
  'taxObligationCompany',
  'taxCurConvPath',
] as const;
/** Options the basic sales tax engine does not calculate: read-only, and refused by the API. */
const notCalculated = new Set<string>([
  'conditionalTax',
  'taxLessCashDisc',
  'reverseOnCashDisc',
  'cashDiscOnInvoice',
  'delayTaxCalculation',
  'taxOnOverpayment',
  'mandatoryTaxDirection',
  'calculatePrinciple',
  'taxObligationCompany',
  'taxCurConvPath',
]);
/** Controls of the D365 Sales tax tab that IXApi does not store: D365's default, read-only, never saved. */
const unstoredDefaults: SetupValues = {
  taxItemGroupDefault: '',
  applyTaxationRules: false,
  checkSalesTaxTransaction: false,
  validateTaxCode: false,
  checkSalesTaxCode: 'none',
  combineTaxSettlement: false,
  populateTaxDimensions: false,
  mandatoryItemTaxGroup: false,
  vendorCashDiscOnInvoice: false,
  taxAmountPerInvoiceLine: false,
  includeCorrections: false,
  vatStatementFormat: '',
  taxCategoryHierarchy: '',
};

/**
 * D365 General ledger parameters > Sales tax (TaxParameters): the General and Tax options FastTabs,
 * shared by the ledger parameters form and the standalone sales tax parameters page.
 */
export function taxParameterSections(t: Translate, tab?: string): SetupSectionConfig[] {
  const label = (name: string, fallback: string) => t(`taxParameters.fields.${name}`, fallback);
  const group = (name: string, fallback: string) => t(`taxParameters.groups.${name}`, fallback);
  const boolean = (
    name: string,
    fallback: string,
    column: string,
    groupName?: string
  ): SetupField => ({
    name,
    label: label(name, fallback),
    type: 'boolean',
    disabled: notCalculated.has(name) || name in unstoredDefaults,
    column,
    group: groupName,
  });
  const select = (
    name: string,
    fallback: string,
    column: string,
    options: Array<[string, string]>,
    groupName?: string
  ): SetupField => ({
    name,
    label: label(name, fallback),
    type: 'select',
    disabled: notCalculated.has(name) || name in unstoredDefaults,
    column,
    group: groupName,
    options: options.map(([value, text]) => ({ value, label: text })),
  });
  const indexed = (texts: string[]): Array<[string, string]> =>
    texts.map((text, value) => [String(value), text]);
  return [
    {
      id: 'tax-general',
      tab,
      title: t('taxParameters.sections.general', 'General'),
      fields: [
        select('taxItemGroupDefault', 'Item sales tax group', 'c1', [['', '']]),
        select(
          'taxCalculationDateType',
          'Calculation date type',
          'c1',
          indexed(['Invoice date', 'Delivery date', 'Document date'])
        ),
        select(
          'taxObligationCompany',
          'Legal entity for intercompany tax posting',
          'c2',
          indexed(['Destination', 'Source'])
        ),
        select('calculatePrinciple', 'Calculation method', 'c2', indexed(['Total', 'Line'])),
        boolean('journalInclTax', 'Amounts include sales tax', 'c3'),
        boolean('delayTaxCalculation', 'Delayed tax calculation', 'c3'),
        boolean('applyTaxationRules', 'Apply sales tax taxation rules', 'c4'),
        boolean('conditionalTax', 'Conditional sales tax', 'c4'),
        boolean('checkIntersection', 'Check intersection of sales tax groups', 'c5'),
        select('checkSalesTaxCode', 'Check sales tax code', 'c5', [['none', 'None']]),
        boolean('checkSalesTaxTransaction', 'Check sales tax transaction', 'c6'),
        boolean('mandatoryTaxDirection', 'Tax direction requirement', 'c6'),
        boolean('validateTaxCode', 'Validate tax code', 'c7'),
        select(
          'taxCurConvPath',
          'Sales tax conversion',
          'c7',
          indexed(['Accounting currency', 'Reporting currency'])
        ),
        boolean('combineTaxSettlement', 'Combine transactions for tax settlement', 'c7'),
        boolean('populateTaxDimensions', 'Populate financial dimensions for sales tax', 'c7'),
      ],
    },
    {
      id: 'tax-options',
      tab,
      title: t('taxParameters.sections.taxOptions', 'Tax options'),
      fields: [
        boolean(
          'reverseOnCashDisc',
          'Reverse sales tax on cash discount',
          'c1',
          group('cashDiscount', 'Cash discount')
        ),
        boolean('taxLessCashDisc', 'Deduct cash discount before sales tax calculation', 'c1'),
        boolean(
          'cashDiscOnInvoice',
          'Cash discount is calculated on amount including sales tax',
          'c2',
          group('customerCashDiscount', 'Customer cash discount')
        ),
        boolean('mandatoryItemTaxGroup', 'Mandatory item tax groups', 'c2'),
        boolean(
          'vendorCashDiscOnInvoice',
          'Cash discount is calculated on amount including sales tax',
          'c3',
          group('vendorCashDiscount', 'Vendor cash discount')
        ),
        boolean(
          'taxOnOverpayment',
          'Sales tax on overpayment or underpayment',
          'c4',
          group('payment', 'Payment')
        ),
        boolean(
          'taxAmountPerInvoiceLine',
          'Sales tax amount per invoice line',
          'c5',
          group('invoice', 'Invoice')
        ),
        boolean(
          'includeCorrections',
          'Include corrections',
          'c6',
          group('specialReport', 'Special report')
        ),
        select(
          'vatStatementFormat',
          'VAT statement format mapping',
          'c7',
          [['', '']],
          group('electronicReporting', 'Electronic reporting')
        ),
        select(
          'taxCategoryHierarchy',
          'Category hierarchy',
          'c7',
          [['', '']],
          group('goodsAndServiceTaxCategory', 'Goods and service tax category')
        ),
      ],
    },
  ];
}

/** Form values of the stored TaxParameters, plus the read-only defaults of the unstored controls. */
export function taxParameterValues(data: TaxParameters): SetupValues {
  return {
    ...Object.fromEntries(flags.map((f) => [f, data[f] === 1])),
    ...Object.fromEntries(choices.map((f) => [f, String(data[f])])),
    ...unstoredDefaults,
  };
}

/** TaxParameters to save from the form values; unstored controls are never sent. */
export function taxParameterInput(values: SetupValues): TaxParameters {
  return {
    ...Object.fromEntries(flags.map((f) => [f, values[f] ? 1 : 0])),
    ...Object.fromEntries(choices.map((f) => [f, Number(values[f] ?? 0)])),
  } as unknown as TaxParameters;
}
