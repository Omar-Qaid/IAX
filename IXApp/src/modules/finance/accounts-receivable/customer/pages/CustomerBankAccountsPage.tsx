import React from 'react';
import { useParams } from 'react-router-dom';
import { useMediaQuery, useTheme } from '@mui/material';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { DetailFieldConfig, EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import {
  customerBankAccountApi as api,
  type CustomerBankAccount,
} from '../api/customerBankAccountApi';
import { ACCOUNTS_RECEIVABLE_ROUTE_PATHS } from '../../routes/accountsReceivableRoutePaths';

const textFields = [
  'bankIBAN',
  'swiftNo',
  'bankGroupId',
  'bankContractAccount',
  'currencyCode',
  'custPaymentTextCode',
  'msgToBank',
  'contactPerson',
  'phone',
  'phoneLocal',
  'cellularPhone',
  'teleFax',
  'email',
  'url',
  'registrationNum',
] as const;
export function CustomerBankAccountsPage(): React.ReactElement {
  const { accountNum = '' } = useParams<{ accountNum: string }>();
  const company = useCompanyStore((state) => state.currentCompany);
  const compact = useMediaQuery(useTheme().breakpoints.down('md'));
  const { t } = useAppTranslation();
  const label = (name: string) => t(`customerBankAccounts.${name}`);
  const field = (name: string, width = 184): DetailFieldConfig => ({
    name,
    label: label(name),
    type: 'text',
    width,
  });
  const config: EnterpriseListDetailsConfig<CustomerBankAccount> = {
    recordTableName: 'CustBankAccount',
    getAuditRecordId: (record) => record.recId,
    subtitle: accountNum,
    dataSource: {
      type: 'remote',
      key: `customer-bank-accounts:${company}:${accountNum}`,
      load: async (signal) =>
        (await api.list(signal)).filter(
          (row) => row.custAccount.toLocaleLowerCase() === accountNum.toLocaleLowerCase()
        ),
      create: (record) => api.create({ ...record, custAccount: accountNum }),
      update: (record) => api.update({ ...record, custAccount: accountNum }),
      delete: api.delete,
    },
    createRecord: () => ({
      id: `new-${crypto.randomUUID()}`,
      recId: 0,
      accountId: '',
      custAccount: accountNum,
      name: '',
      accountNum: '',
      bankAccountType: 0,
      bankCodeType: 0,
      ...Object.fromEntries(textFields.map((name) => [name, ''])),
    }),
    getPrimaryText: (record) => record.accountId,
    getSecondaryText: (record) => record.name,
    matchesSearch: (record, query) =>
      `${record.accountId} ${record.name} ${record.accountNum}`
        .toLocaleLowerCase()
        .includes(query.toLocaleLowerCase()),
    headerFields: [
      {
        id: 'accountId',
        label: label('accountId'),
        width: 98,
        disabledWhen: (record) => record.recId > 0,
        getValue: (record) => record.accountId,
        setValue: (record, value) => ({ ...record, accountId: String(value) }),
      },
      {
        id: 'name',
        label: t('fields.name'),
        width: 205,
        getValue: (record) => record.name,
        setValue: (record, value) => ({ ...record, name: String(value) }),
      },
      {
        id: 'accountNum',
        label: label('accountNum'),
        width: 205,
        getValue: (record) => record.accountNum,
        setValue: (record, value) => ({ ...record, accountNum: String(value) }),
      },
    ],
    getValues: (record) => ({
      ...Object.fromEntries(textFields.map((name) => [name, String(record[name] ?? '')])),
      custAccount: record.custAccount,
      bankAccountType: String(record.bankAccountType ?? 0),
      bankCodeType: String(record.bankCodeType ?? 0),
    }),
    setValues: (record, values) => ({
      ...record,
      ...Object.fromEntries(textFields.map((name) => [name, String(values[name] ?? '')])),
      bankAccountType: Number(values.bankAccountType),
      bankCodeType: Number(values.bankCodeType),
    }),
    sections: [
      {
        id: 'general',
        title: t('common.general'),
        gridTemplateColumns: 'repeat(5, minmax(205px, 205px))',
        columnGap: '48px',
        groups: [
          {
            id: 'identification',
            title: label('identification'),
            fields: [
              {
                ...field('custAccount', 151),
                disabled: true,
                masterRoute: ACCOUNTS_RECEIVABLE_ROUTE_PATHS.CUSTOMERS,
              },
            ],
          },
          {
            id: 'bank',
            fields: [
              field('bankGroupId', 151),
              {
                name: 'bankCodeType',
                label: label('bankCodeType'),
                type: 'select',
                width: 151,
                options: ['None', 'AT', 'BL', 'CC', 'CP', 'CH', 'FW', 'SC'].map((value, index) => ({
                  value: String(index),
                  label: value === 'None' ? t('common.none', 'None') : value,
                })),
              },
            ],
          },
          {
            id: 'routing',
            fields: [field('registrationNum', 98), field('bankContractAccount', 151)],
          },
          { id: 'international', fields: [field('swiftNo', 151), field('bankIBAN', 205)] },
          {
            id: 'type',
            fields: [
              {
                name: 'bankAccountType',
                label: label('bankAccountType'),
                type: 'select',
                width: 205,
                options: ['checking', 'savings', 'bankGirot', 'plusGirot', 'payroll'].map(
                  (name, value) => ({ value: String(value), label: label(name) })
                ),
              },
              field('currencyCode', 98),
            ],
          },
        ],
      },
      {
        id: 'payment',
        title: label('payment'),
        gridTemplateColumns: 'repeat(2, minmax(205px, 205px))',
        columnGap: '48px',
        groups: [
          { id: 'text', fields: [field('custPaymentTextCode', 98)] },
          { id: 'message', fields: [field('msgToBank', 205)] },
        ],
      },
      {
        id: 'contact',
        title: label('contact'),
        defaultExpanded: false,
        columns: 4,
        groups: [
          { id: 'person', fields: [field('contactPerson'), field('phone'), field('phoneLocal')] },
          { id: 'mobile', fields: [field('cellularPhone'), field('teleFax')] },
          { id: 'online', fields: [field('email'), field('url')] },
        ],
      },
    ],
    validate: (record) => ({
      ...(!record.accountId.trim()
        ? { accountId: t('validation.required', { field: label('accountId') }) }
        : {}),
    }),
    permissions: {
      view: PERMISSIONS.CUSTOMER_VIEW,
      create: PERMISSIONS.CUSTOMER_CREATE,
      edit: PERMISSIONS.CUSTOMER_UPDATE,
      delete: PERMISSIONS.CUSTOMER_DELETE,
    },
    presentation: { mode: 'list', listInitiallyVisible: !compact, listWidth: 264 },
  };
  return (
    <ListDetailsPage
      key={`${company}:${accountNum}`}
      variant="enterprise"
      title={label('title')}
      config={config}
    />
  );
}
