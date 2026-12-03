import type { TFunction } from 'i18next';
import type { DetailValues, ListDetailsHeaderField } from '@patterns/list-details/types';
import type { CustomerPaymentSetupRecord } from '../api/customerPaymentSetupApi';

export const customerPaymentMethodFlags = [
  'isSepa',
  'directDebit',
  'bridgingAccountByBank',
  'useGerImport',
  'useGerConfiguration',
] as const;

export function customerPaymentMethodValues(source: Record<string, unknown>): DetailValues {
  return {
    ...Object.fromEntries(
      customerPaymentMethodFlags.map((name) => [name, Number(source[name] ?? 0) === 1])
    ),
    typeOfDraft: String(source.typeOfDraft ?? 0),
    lastSequenceNumber: Number(source.lastSequenceNumber ?? 0),
    lastSequenceNumToday: Number(source.lastSequenceNumToday ?? 0),
    lastSequenceNumDate: String(source.lastSequenceNumDate ?? '').slice(0, 10),
  };
}

export function customerPaymentMethodSource(
  source: Record<string, unknown>,
  values: DetailValues
): Record<string, unknown> {
  return {
    ...source,
    ...Object.fromEntries(customerPaymentMethodFlags.map((name) => [name, values[name] ? 1 : 0])),
    typeOfDraft: Number(values.typeOfDraft ?? 0),
  };
}

export function customerPaymentMethodHeaders(
  t: TFunction
): ListDetailsHeaderField<CustomerPaymentSetupRecord>[] {
  return [
    {
      id: 'days',
      label: t('paymentMethods.fields.gracePeriod'),
      type: 'number',
      width: 86,
      getValue: (record) => record.days,
      setValue: (record, value) => ({ ...record, days: Number(value) }),
    },
    ...(
      [
        [
          'paymStatus',
          'paymentStatus',
          ['none', 'sent', 'received', 'confirmed', 'rejected', 'delete', 'sentDelete', 'deleted'],
        ],
        [
          'paymentType',
          'paymentType',
          ['other', 'electronicPayment', 'check', 'billOfExchange', 'creditCard'],
        ],
      ] as const
    ).map(([id, label, options]): ListDetailsHeaderField<CustomerPaymentSetupRecord> => ({
      id,
      label: t(`paymentMethods.fields.${label}`),
      type: 'select',
      width: id === 'paymStatus' ? 134 : 184,
      options: options.map((key, value) => ({
        value: String(value),
        label: t(`paymentMethods.enumLabels.${key}`),
      })),
      getValue: (record) => String(record.source[id] ?? 0),
      setValue: (record, value) => ({
        ...record,
        source: { ...record.source, [id]: Number(value) },
      }),
    })),
  ];
}
