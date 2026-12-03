import type {
  DetailFieldConfig,
  DetailSectionConfig,
  DetailValues,
} from '@patterns/list-details/types';
import type { Invoice } from './freeTextInvoiceModel';
import type { useFreeTextInvoiceDocument } from './useFreeTextInvoiceDocument';

type HeaderScope = {
  t: ReturnType<typeof useFreeTextInvoiceDocument>['t'];
  fields: Record<string, DetailFieldConfig>;
  values: DetailValues;
  display: Invoice;
  customerName: string;
};

export function buildFreeTextInvoiceHeaderSections({
  t,
  fields,
  values,
  display,
  customerName,
}: HeaderScope) {
  const group = (id: string, title: string, groupFields: DetailFieldConfig[]) => ({
    id,
    title: title.toUpperCase(),
    fields: groupFields,
  });
  // Lines tab: compact header FastTab (one row of field groups), like sales order.
  const compactHeader: DetailSectionConfig = {
    id: 'invoice-header',
    title: t('freeTextInvoices.header'),
    visualVariant: 'legalEntity',
    columns: 5,
    groups: [
      group('customer', t('fields.customer'), [fields.customerAccount, fields.customerName]),
      group('invoice', t('freeTextInvoices.invoice'), [fields.invoiceDate, fields.dueDate]),
      group('references', t('fields.description'), [fields.invoiceAccount, fields.description]),
      group('sales-tax', t('freeTextInvoices.salesTax'), [fields.currencyCode, fields.taxGroup]),
      group('payment', t('freeTextInvoices.payment'), [fields.paymentTerms, fields.paymentMethod]),
    ],
  };
  // Header tab, laid out like D365 CustFreeInvoice: a General FastTab (invoice, currency, posting,
  // status, sales tax, payment) headed by the due date, then a Customer FastTab headed by the
  // customer and invoice accounts.
  const headerSections: DetailSectionConfig[] = [
    {
      id: 'header-general',
      title: t('common.general'),
      visualVariant: 'legalEntity',
      columns: 6,
      summaryItems: [
        { id: 'dueDate', label: t('freeTextInvoices.dueDate'), value: values.dueDate },
      ],
      groups: [
        group('invoice', t('freeTextInvoices.invoice'), [fields.invoiceDate, fields.dueDate]),
        group('currency', t('fields.currency'), [fields.currencyCode, fields.description]),
        group('posting', t('freeTextInvoices.posting'), [fields.postingProfile]),
        group('status', t('common.status'), [fields.posted, fields.invoiceId]),
        group('sales-tax', t('freeTextInvoices.salesTax'), [fields.taxGroup]),
        group('payment', t('freeTextInvoices.payment'), [
          fields.paymentTerms,
          fields.paymentMethod,
        ]),
      ],
    },
    {
      id: 'header-customer',
      title: t('fields.customer'),
      visualVariant: 'legalEntity',
      columns: 6,
      summaryItems: [
        {
          id: 'customerAccount',
          label: t('fields.customerAccount'),
          value: display.customerAccount,
          accent: true,
        },
        {
          id: 'invoiceAccount',
          label: t('fields.invoiceAccount'),
          value: values.invoiceAccount,
          accent: true,
        },
        { id: 'customerName', label: t('fields.customerName'), value: customerName },
      ],
      groups: [
        group('customer', t('fields.customer'), [fields.customerAccount, fields.customerName]),
        group('invoice-account', t('fields.invoiceAccount'), [fields.invoiceAccount]),
      ],
    },
  ];
  return { compactHeader, headerSections };
}
