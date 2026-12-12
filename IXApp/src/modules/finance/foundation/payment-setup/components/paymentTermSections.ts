import type { TFunction } from 'i18next';
import type { DetailSectionConfig, DetailValues } from '@patterns/list-details/types';
import { FOUNDATION_ROUTE_PATHS } from '../../routes/foundationRoutePaths';

/** Only fields present in PaymTermDto; the reference's default-terms switch has no contract. */
export const paymentTermBooleanFields = [
  'cash',
  'shipCarrierCertifiedCheck',
  'creditCardCreditCheck',
] as const;
export const paymentTermNumberFields = [
  'paymMethod',
  'cutOffDay',
  'creditCardPaymentType',
] as const;

export function paymentTermValues(source: Record<string, unknown>): DetailValues {
  return {
    ...Object.fromEntries(
      paymentTermBooleanFields.map((name) => [name, Number(source[name] ?? 0) === 1])
    ),
    ...Object.fromEntries(paymentTermNumberFields.map((name) => [name, String(source[name] ?? 0)])),
    paymSched: String(source.paymSched ?? ''),
    paymDayId: String(source.paymDayId ?? ''),
    // Shown as D365 shows them; no operation reads them yet, so the form keeps them read only.
    customerUpdateDueDate: String(source.customerUpdateDueDate ?? 0),
    cashLedgerDimension: Number(source.cashLedgerDimension ?? 0)
      ? String(source.cashLedgerDimension)
      : '',
  };
}

export function paymentTermSource(
  source: Record<string, unknown>,
  values: DetailValues
): Record<string, unknown> {
  return {
    ...source,
    ...Object.fromEntries(paymentTermBooleanFields.map((name) => [name, values[name] ? 1 : 0])),
    ...Object.fromEntries(paymentTermNumberFields.map((name) => [name, Number(values[name] ?? 0)])),
    paymSched: String(values.paymSched ?? ''),
    paymDayId: String(values.paymDayId ?? ''),
  };
}

export function paymentTermSections(t: TFunction, paymMethod = 0): DetailSectionConfig[] {
  const label = (key: string) => t(`paymentTerms.fields.${key}`);
  return [
    {
      id: 'general',
      title: t('paymentTerms.sections.setup'),
      gridTemplateColumns: 'repeat(5, minmax(184px, 184px))',
      columnGap: '41px',
      groups: [
        {
          id: 'method',
          fields: [
            {
              name: 'paymMethod',
              label: label('paymentMethod'),
              type: 'select',
              width: 184,
              options: ['net', 'currentMonth', 'cod', 'cutOffDate'].map((key, value) => ({
                value: String(value),
                label: t(`paymentTerms.methods.${key}`),
              })),
            },
            { name: 'cash', label: label('cashPayment'), type: 'boolean' },
          ],
        },
        {
          id: 'period',
          fields: [
            { name: 'months', label: label('months'), type: 'number', width: 86 },
            { name: 'days', label: label('days'), type: 'number', width: 86 },
          ],
        },
        {
          id: 'schedule',
          fields: [
            {
              name: 'paymSched',
              label: label('paymentSchedule'),
              type: 'text',
              width: 134,
              masterRoute: FOUNDATION_ROUTE_PATHS.PAYMENT_SCHEDULES,
              previewEntity: 'paymentSchedule',
            },
            // D365 PaymDay: the due date moves to the next payment day; checked when invoicing.
            {
              name: 'paymDayId',
              label: label('paymentDay'),
              type: 'text',
              width: 134,
              masterRoute: FOUNDATION_ROUTE_PATHS.PAYMENT_DAYS,
              previewEntity: 'paymentDay',
            },
          ],
        },
        {
          id: 'cutoff',
          fields: [
            {
              name: 'cutOffDay',
              label: label('cutoffDay'),
              type: 'number',
              width: 86,
              disabled: paymMethod !== 3,
            },
          ],
        },
        {
          id: 'due-date',
          fields: [
            {
              name: 'customerUpdateDueDate',
              label: label('dueDateUpdate'),
              type: 'select',
              width: 184,
              disabled: true,
              options: ['noUpdate', 'update'].map((key, value) => ({
                value: String(value),
                label: t(`paymentTerms.dueDateUpdates.${key}`),
              })),
            },
            {
              name: 'cashLedgerDimension',
              label: label('cash'),
              type: 'text',
              width: 184,
              disabled: true,
            },
          ],
        },
      ],
    },
    {
      id: 'other',
      title: t('paymentTerms.sections.other'),
      gridTemplateColumns: 'repeat(3, minmax(184px, 184px))',
      columnGap: '41px',
      groups: [
        {
          id: 'certified',
          fields: [
            {
              name: 'shipCarrierCertifiedCheck',
              label: label('certifiedCompanyCheck'),
              type: 'boolean',
            },
          ],
        },
        {
          id: 'payment',
          fields: [
            {
              name: 'creditCardPaymentType',
              label: label('paymentType'),
              type: 'select',
              width: 134,
              options: ['none', 'authorize', 'payment', 'refund'].map((key, value) => ({
                value: String(value),
                label: t(`paymentTerms.paymentTypes.${key}`),
              })),
            },
          ],
        },
        {
          id: 'credit',
          fields: [{ name: 'creditCardCreditCheck', label: label('creditCheck'), type: 'boolean' }],
        },
      ],
    },
  ];
}
