import React from 'react';
import { useMediaQuery, useTheme } from '@mui/material';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { paymentDayApi as api, type PaymentDay } from '../api/paymentDayApi';
import { PaymentDayLines } from '../components/PaymentDayLines';

const fresh = (): PaymentDay => ({
  id: `new-${crypto.randomUUID()}`,
  recId: 0,
  paymDayId: '',
  description: '',
});

/**
 * D365 Accounts receivable > Payments setup > Payment days (PaymDay, PaymDayLine). Payment terms
 * that name a payment day move their calculated due date forward to the next day its lines name.
 */
export function PaymentDayPage(): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const compact = useMediaQuery(useTheme().breakpoints.down('md'));
  const label = (name: string) => t(`paymentDays.${name}`);
  const config: EnterpriseListDetailsConfig<PaymentDay> = {
    recordTableName: 'PaymDay',
    getAuditRecordId: (record) => record.recId,
    dataSource: {
      type: 'remote',
      key: `payment-days:${company}`,
      load: api.list,
      create: api.create,
      update: api.update,
      delete: api.delete,
    },
    createRecord: fresh,
    getPrimaryText: (record) => record.paymDayId,
    getSecondaryText: (record) => record.description,
    matchesSearch: (record, query) =>
      `${record.paymDayId} ${record.description}`
        .toLocaleLowerCase()
        .includes(query.toLocaleLowerCase()),
    headerFields: [
      {
        id: 'paymDayId',
        label: label('paymentDay'),
        width: 86,
        disabledWhen: (record) => record.recId > 0,
        getValue: (record) => record.paymDayId,
        setValue: (record, value) => ({ ...record, paymDayId: String(value) }),
      },
      {
        id: 'description',
        label: t('fields.description'),
        width: 184,
        getValue: (record) => record.description,
        setValue: (record, value) => ({ ...record, description: String(value) }),
      },
    ],
    getValues: () => ({}),
    setValues: (record) => record,
    sections: ({ record }) => [
      {
        id: 'lines',
        title: label('lines'),
        defaultExpanded: true,
        content: <PaymentDayLines key={`${company}:${record.recId}`} paymentDay={record} />,
      },
    ],
    validate: (record): Record<string, string> =>
      !record.paymDayId.trim()
        ? { paymDayId: t('validation.required', { field: label('paymentDay') }) }
        : record.paymDayId.length > 10
          ? { paymDayId: t('validation.maxLength', { field: label('paymentDay'), max: 10 }) }
          : {},
    permissions: {
      view: PERMISSIONS.PAYMENT_TERM_VIEW,
      create: PERMISSIONS.PAYMENT_TERM_CREATE,
      edit: PERMISSIONS.PAYMENT_TERM_EDIT,
      delete: PERMISSIONS.PAYMENT_TERM_DELETE,
    },
    presentation: { mode: 'list', listInitiallyVisible: !compact },
  };
  return (
    <ListDetailsPage key={company} variant="enterprise" title={label('title')} config={config} />
  );
}
