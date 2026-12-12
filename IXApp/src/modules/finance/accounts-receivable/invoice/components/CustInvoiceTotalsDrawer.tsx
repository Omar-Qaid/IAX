import React from 'react';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import {
  DocumentTotalsDrawer,
  type DocumentTotalsField,
  type DocumentTotalsSection,
} from '@patterns/document/DocumentTotalsDrawer';
import type { CustInvoiceJournalRecord } from '../api/custInvoiceJournalApi';

export interface CustInvoiceTotalsDrawerProps {
  open: boolean;
  onClose: () => void;
  invoice: CustInvoiceJournalRecord;
}

/** Dates IXApi stores as "no date" (DateTime.MinValue or the 1900 default) show empty, as in D365. */
const storedDate = (value?: string) =>
  value && !value.startsWith('0001') && !value.startsWith('1900') ? value.slice(0, 10) : '';

/**
 * D365 Totals pane of a posted customer invoice (CustInvoiceJour): Totals, Invoice and Customer
 * tabs, shared by the invoice journal and Open customer invoices. Only stored fields are shown.
 */
export function CustInvoiceTotalsDrawer({
  open,
  onClose,
  invoice: row,
}: CustInvoiceTotalsDrawerProps): React.ReactElement {
  const { t, isRtl } = useAppTranslation();
  const totals = (key: string) => t(`custInvoiceJournal.totalsDrawer.${key}`);
  const number = new Intl.NumberFormat(isRtl ? 'ar-SA' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const money = (value?: number) => number.format(value ?? 0);
  const field = (
    id: string,
    label: string,
    value: React.ReactNode,
    emphasized?: boolean
  ): DocumentTotalsField => ({ id, label, value, emphasized });
  const sections: DocumentTotalsSection[] = [
    {
      id: 'totals',
      title: totals('totalsTab'),
      columns: [
        {
          id: 'amounts',
          fields: [
            field(
              'exchRate',
              totals('exchangeRate'),
              `${row.exchRate ?? ''} ${row.currencyCode}`.trim()
            ),
            field('lineDisc', totals('lineDiscount'), money(row.sumLineDisc)),
            field(
              'subtotal',
              totals('salesSubtotal'),
              money(row.salesBalance ?? row.invoiceAmount - row.salesTaxAmount)
            ),
            field('endDisc', totals('totalDiscount'), money(row.endDisc)),
            field('markup', totals('totalCharges'), money(row.sumMarkup)),
            field('tax', totals('salesTax'), money(row.salesTaxAmount)),
            field('invoice', totals('invoiceAmount'), money(row.invoiceAmount), true),
            field('cashDisc', totals('cashDiscount'), money(row.cashDisc)),
            field('cashDiscDate', totals('cashDiscountDate'), storedDate(row.cashDiscDate)),
          ],
        },
      ],
    },
    {
      id: 'invoice',
      title: totals('invoiceTab'),
      columns: [
        {
          id: 'invoice',
          title: totals('invoiceGroup'),
          fields: [
            field('invoiceId', t('custInvoiceJournal.invoice'), row.invoiceId),
            field('date', t('custInvoiceJournal.date'), storedDate(row.invoiceDate)),
          ],
        },
        {
          id: 'due',
          fields: [
            field('due', totals('due'), storedDate(row.dueDate)),
            field('voucher', t('custInvoiceJournal.voucher'), row.ledgerVoucher),
          ],
        },
        {
          id: 'quantity',
          title: totals('quantityGroup'),
          fields: [
            field('qty', totals('quantity'), number.format(row.qty ?? 0)),
            field('volume', totals('volume'), number.format(row.volume ?? 0)),
            field('weight', totals('weight'), number.format(row.weight ?? 0)),
          ],
        },
      ],
    },
    {
      id: 'customer',
      title: totals('customerTab'),
      columns: [
        {
          id: 'customer',
          title: totals('customerGroup'),
          fields: [
            field('orderAccount', totals('customerAccount'), row.orderAccount ?? ''),
            field('invoiceAccount', t('custInvoiceJournal.invoiceAccount'), row.invoiceAccount),
            field('name', t('custInvoiceJournal.name'), row.invoicingName),
            field(
              'oneTime',
              totals('oneTimeCustomer'),
              row.oneTimeCustomer ? t('common.yes') : t('common.no')
            ),
            field('custGroup', totals('group'), row.custGroup ?? ''),
            field('postingProfile', totals('postingProfile'), row.postingProfile ?? ''),
          ],
        },
        {
          id: 'region',
          title: totals('countryRegionGroup'),
          fields: [
            field('language', totals('language'), row.languageId ?? ''),
            field('currency', totals('currency'), row.currencyCode),
            field('rate', totals('rate'), row.exchRate ?? ''),
          ],
        },
      ],
    },
  ];
  return (
    <DocumentTotalsDrawer
      open={open}
      onClose={onClose}
      title={totals('title')}
      viewLabel={t('common.standardView')}
      okLabel={t('common.close')}
      showCalculationBasis={false}
      sections={sections}
    />
  );
}
