import type { PaymentJournalLine } from '../api/ledgerJournalApi';
import type { JournalFieldGroup } from '../components/JournalShared';
import type { JournalLineFieldHelpers, LedgerJournalCustomization } from './journalKinds';

/**
 * D365 payment journal line forms (Customer payments, LedgerJournalTransCustPaym): the line tabs
 * General, Payment fee, Bank, History and Payment, laid out column by column as the form shows them.
 * The party journal passes its own History group title (CUSTOMER); everything else is shared.
 */
export function paymentJournalLineLayout(
  partyTitle: string
): Pick<LedgerJournalCustomization, 'lineTabs' | 'lineTabGroups'> {
  const groups = (
    tab: string,
    line: PaymentJournalLine,
    { header, field, missing, date, rate, settlementType }: JournalLineFieldHelpers
  ): JournalFieldGroup[] | undefined => {
    // Fields the line grid does not edit stay read only on the tabs, as in D365.
    const shown = (key: keyof PaymentJournalLine, label: string) => ({
      label,
      value: String(line[key] ?? ''),
    });
    if (tab === 'General')
      return [
        {
          fields: [
            shown('voucher', 'Voucher'),
            field('transDate', 'Date'),
            { label: 'Transfer', value: line.transfer, toggle: true },
          ],
        },
        {
          title: 'Account',
          fields: [
            shown('company', 'Company'),
            { label: 'Account type', value: partyTitle },
            field('ledgerDimensionName', 'Account'),
          ],
        },
        {
          fields: [
            field('txt', 'Description'),
            field('amountCurDebit', 'Debit'),
            field('amountCurCredit', 'Credit'),
            field('currencyCode', 'Currency'),
          ],
        },
        {
          title: 'Offset account',
          fields: [
            shown('offsetCompany', 'Offset company'),
            field('offsetAccountType', 'Offset account type'),
          ],
        },
        {
          fields: [
            field('offsetLedgerDimension', 'Offset account'),
            missing('Offset transaction text'),
            shown('taxGroup', 'Sales tax group'),
          ],
        },
        {
          fields: [
            shown('taxItemGroup', 'Item sales tax group'),
            missing('Use sales direction from main account', true),
            { label: 'Exchange rate', value: rate(line.exchRate), heading: 'Exchange rates' },
          ],
        },
        {
          fields: [
            { label: 'Secondary exchange rate', value: rate(line.exchRateSecond) },
            missing('Calculation method'),
            missing('Cross rate'),
          ],
        },
        {
          title: 'Reporting exchange rates',
          fields: [
            { label: 'Exchange rate', value: rate(line.reportingCurrencyExchRate) },
            {
              label: 'Secondary exchange rate',
              value: rate(line.reportingCurrencyExchRateSecondary),
            },
            missing('Cross rate'),
            missing('Calculation method'),
          ],
        },
        { title: 'Posting', fields: [{ label: 'Release date', value: date(line.releaseDate) }] },
      ];
    if (tab === 'Bank')
      return [
        {
          title: 'Bank',
          fields: [
            shown('bankTransType', 'Bank transaction type'),
            field('paymReference', 'Payment reference'),
          ],
        },
        { fields: [{ label: 'Use a deposit slip', value: line.bankDepositVoucher, toggle: true }] },
        { fields: [shown('bankDepositNum', 'Deposit slip')] },
        { fields: [missing('Bank transaction summarization ID')] },
        { title: 'Third-party bank', fields: [missing('Account identification')] },
      ];
    if (tab === 'History')
      return [
        { title: 'Whole journal', fields: [missing('Reported as ready by')] },
        { fields: [missing('Approved by'), missing('Rejected by')] },
        {
          fields: [
            {
              label: 'Posted on',
              value: header?.posted ? header.postedDateTime.replace('T', ' ').slice(0, 19) : '',
            },
            missing('Errors detected'),
          ],
        },
        {
          title: 'Intercompany accounting',
          fields: [
            shown('foreignCompany', 'Foreign company accounts'),
            shown('foreignVoucher', 'Foreign voucher'),
          ],
        },
        { title: partyTitle, fields: [missing('Date of import')] },
        { title: 'Export payments', fields: [missing('File generated on'), missing('Counter')] },
      ];
    if (tab === 'Payment')
      return [
        {
          fields: [
            field('paymMode', 'Method of payment'),
            shown('paymSpec', 'Payment specification'),
            { label: 'Prepayment journal voucher', value: line.prepayment, toggle: true },
          ],
        },
        { fields: [missing('Payment ID'), missing('Note')] },
        {
          fields: [
            missing('Payment includes withholding tax', true),
            { ...field('due', 'Due date'), heading: 'Due' },
          ],
        },
        {
          title: 'Posting',
          fields: [
            shown('postingProfile', 'Posting profile'),
            missing('Offset posting profile'),
            { label: 'Settlement type', value: settlementType(line) },
          ],
        },
        {
          title: 'Document',
          fields: [
            field('documentNum', 'Document'),
            field('documentDate', 'Document date'),
            { label: 'Date of vendor VAT register', value: date(line.vendorVatDate) },
          ],
        },
        {
          title: 'Notification to the central bank',
          fields: [missing('Central bank purpose code')],
        },
        { fields: [missing('Purpose text'), missing('Import date')] },
        {
          title: 'Document type:',
          fields: [missing('Name'), { ...missing('Service level'), heading: 'Payment codes' }],
        },
        {
          fields: [
            missing('Local instrument'),
            missing('Category purpose'),
            missing('Charge bearer'),
          ],
        },
      ];
    return undefined;
  };
  return {
    lineTabs: () => ['General', 'Payment fee', 'Bank', 'History', 'Payment'],
    lineTabGroups: (tab, line, _standard, helpers) => groups(tab, line, helpers),
  };
}
