import React from 'react';
import { useMediaQuery, useTheme } from '@mui/material';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { DetailFieldConfig, EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { paymentScheduleApi as api, type PaymentSchedule } from '../api/paymentScheduleApi';
import { PaymentScheduleLines } from '../components/PaymentScheduleLines';

const numericFields = [
  'numOfPayment',
  'amountCur',
  'lowestAmount',
  'payBy',
  'periodUnit',
  'qtyUnit',
  'taxDistribution',
  'mcrMiscChargeDist',
  'mcrMinOrderValue',
  'mcrMaxOrderValue',
  'mcrMinNumInstallments',
  'mcrMaxNumInstallments',
] as const;
const fresh = (): PaymentSchedule => ({
  id: `new-${crypto.randomUUID()}`,
  recId: 0,
  name: '',
  description: '',
  numOfPayment: 0,
  amountCur: 0,
  lowestAmount: 0,
  payBy: 0,
  periodUnit: 0,
  qtyUnit: 0,
  taxDistribution: 0,
  mcrMiscChargeDist: 0,
  mcrMinOrderValue: 0,
  mcrMaxOrderValue: 0,
  mcrMinNumInstallments: 0,
  mcrMaxNumInstallments: 0,
  mcrFlexiblePlan: 0,
});

export function PaymentSchedulePage(): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const compact = useMediaQuery(useTheme().breakpoints.down('md'));
  const label = (name: string) => t(`paymentSchedules.${name}`);
  const number = (name: (typeof numericFields)[number]): DetailFieldConfig => ({
    name,
    label: label(name),
    type: 'number',
    width: 86,
  });
  const select = (name: string, options: string[]): DetailFieldConfig => ({
    name,
    label: label(name),
    type: 'select',
    width: 184,
    options: options.map((key, value) => ({ value: String(value), label: label(key) })),
  });
  const config: EnterpriseListDetailsConfig<PaymentSchedule> = {
    recordTableName: 'PaymSched',
    getAuditRecordId: (record) => record.recId,
    dataSource: {
      type: 'remote',
      key: `payment-schedules:${company}`,
      load: api.list,
      create: api.create,
      update: api.update,
      delete: api.delete,
    },
    createRecord: fresh,
    getPrimaryText: (record) => record.name,
    getSecondaryText: (record) => record.description,
    matchesSearch: (record, query) =>
      `${record.name} ${record.description}`
        .toLocaleLowerCase()
        .includes(query.toLocaleLowerCase()),
    headerFields: [
      {
        id: 'name',
        label: label('name'),
        width: 86,
        disabledWhen: (record) => record.recId > 0,
        getValue: (record) => record.name,
        setValue: (record, value) => ({ ...record, name: String(value) }),
      },
      {
        id: 'description',
        label: t('fields.description'),
        width: 184,
        getValue: (record) => record.description,
        setValue: (record, value) => ({ ...record, description: String(value) }),
      },
    ],
    getValues: (record) => ({
      ...Object.fromEntries(numericFields.map((name) => [name, record[name] ?? 0])),
      mcrFlexiblePlan: record.mcrFlexiblePlan === 1,
    }),
    setValues: (record, values) => ({
      ...record,
      ...Object.fromEntries(numericFields.map((name) => [name, Number(values[name] ?? 0)])),
      mcrFlexiblePlan: values.mcrFlexiblePlan ? 1 : 0,
    }),
    sections: ({ record }) => [
      {
        id: 'general',
        title: t('common.general'),
        gridTemplateColumns: 'repeat(6, minmax(184px, 184px))',
        columnGap: '41px',
        groups: [
          {
            id: 'schedule',
            title: label('name'),
            fields: [
              select('payBy', ['total', 'amountByPayment', 'numberOfPayments', 'specified']),
              select('periodUnit', ['day', 'week', 'month', 'year']),
            ],
          },
          { id: 'periods', fields: [number('qtyUnit'), number('numOfPayment')] },
          {
            id: 'amounts',
            fields: [
              number('amountCur'),
              number('lowestAmount'),
              select('taxDistribution', ['proportional', 'firstRate', 'lastRate']),
            ],
          },
          {
            id: 'installments',
            title: label('installments'),
            fields: [
              select('mcrMiscChargeDist', ['none', 'proportional']),
              number('mcrMaxOrderValue'),
            ],
          },
          {
            id: 'minimum',
            fields: [
              number('mcrMinOrderValue'),
              { name: 'mcrFlexiblePlan', label: label('mcrFlexiblePlan'), type: 'boolean' },
            ],
          },
          {
            id: 'limits',
            fields: [number('mcrMinNumInstallments'), number('mcrMaxNumInstallments')],
          },
        ],
      },
      {
        id: 'lines',
        title: label('lines'),
        content: <PaymentScheduleLines key={`${company}:${record.recId}`} schedule={record} />,
      },
    ],
    validate: (record) => ({
      ...(!record.name.trim() ? { name: t('validation.required', { field: label('name') }) } : {}),
      ...Object.fromEntries(
        numericFields
          .filter((name) => !Number.isFinite(record[name]))
          .map((name) => [name, t('validation.invalidNumber')])
      ),
    }),
    permissions: {
      view: PERMISSIONS.PAYMENT_SCHEDULE_VIEW,
      create: PERMISSIONS.PAYMENT_SCHEDULE_CREATE,
      edit: PERMISSIONS.PAYMENT_SCHEDULE_EDIT,
      delete: PERMISSIONS.PAYMENT_SCHEDULE_DELETE,
    },
    presentation: { mode: 'list', listInitiallyVisible: !compact },
  };
  return (
    <ListDetailsPage key={company} variant="enterprise" title={label('title')} config={config} />
  );
}
