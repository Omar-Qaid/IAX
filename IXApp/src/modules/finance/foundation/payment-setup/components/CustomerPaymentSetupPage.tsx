import { GENERAL_LEDGER_ROUTE_PATHS } from '@modules/finance/general-ledger/routes/generalLedgerRoutePaths';
import React from 'react';
import { useMediaQuery, useTheme } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { ledgerJournalApiFor } from '@modules/finance/general-ledger/journal/api/ledgerJournalApi';
import { LEDGER_JOURNAL_AC_TYPE } from '@modules/finance/general-ledger/journal/ledgerJournalAccountType';
import { paymentTermSections, paymentTermSource, paymentTermValues } from './paymentTermSections';
import {
  customerPaymentMethodHeaders,
  customerPaymentMethodSource,
  customerPaymentMethodValues,
} from './customerPaymentMethodFields';
import {
  customerPaymentSetupApi,
  type CustomerPaymentSetupKind,
  type CustomerPaymentSetupRecord,
} from '../api/customerPaymentSetupApi';
/** Existing payment setup forms: persist basic fields and preserve all other returned DTO fields. */
export function CustomerPaymentSetupPage({
  kind,
}: {
  kind: CustomerPaymentSetupKind;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const compact = useMediaQuery(useTheme().breakpoints.down('md'));
  const company = useCompanyStore((state) => state.currentCompany);
  const client = useQueryClient();
  const term = kind === 'terms';
  const api = React.useMemo(() => customerPaymentSetupApi(kind), [kind]);
  // Payment accounts: ledger accounts and bank accounts (dynamic accounts), as the journal lists them.
  const paymentAccounts = useQuery({
    queryKey: ['accounts-receivable', 'payment-method-accounts', company],
    queryFn: ({ signal }) => ledgerJournalApiFor(0).offsets(signal),
    enabled: !term,
    staleTime: 300000,
  });
  const prefix = term ? 'paymentTerms' : 'paymentMethods';
  const codeLabel = t(prefix + (term ? '.fields.term' : '.fields.method'));
  const descriptionLabel = t(prefix + '.fields.description');
  const fresh = (): CustomerPaymentSetupRecord => ({
    id: 'new-' + crypto.randomUUID(),
    recId: 0,
    code: '',
    description: '',
    days: 0,
    months: 0,
    accountType: LEDGER_JOURNAL_AC_TYPE.Ledger,
    paymentLedgerDimension: 0,
    source: {},
  });
  const invalidate = async () => {
    await Promise.all([
      client.invalidateQueries({
        queryKey: ['accounts-receivable', 'customer-quick-create', 'lookups'],
      }),
      client.invalidateQueries({
        queryKey: ['accounts-receivable', 'customer-groups', 'field-lookups'],
      }),
    ]);
  };
  const config: EnterpriseListDetailsConfig<CustomerPaymentSetupRecord> = {
    recordTableName: term
      ? 'PaymTerm'
      : kind === 'vendorMethods'
        ? 'VendPaymModeTable'
        : 'CustPaymModeTable',
    getAuditRecordId: (record) => record.recId,
    dataSource: {
      type: 'remote',
      key: 'customer-payment-setup:' + kind + ':' + company,
      load: api.list,
      create: async (record) => {
        const result = await api.create(record);
        await invalidate();
        return result;
      },
      update: async (record) => {
        const result = await api.update(record);
        await invalidate();
        return result;
      },
      delete: async (record) => {
        await api.delete(record);
        await invalidate();
      },
    },
    createRecord: fresh,
    getPrimaryText: (record) => record.code,
    getSecondaryText: (record) => record.description,
    getValues: (record) => ({
      ...(term ? paymentTermValues(record.source) : {}),
      ...(kind === 'methods' ? customerPaymentMethodValues(record.source) : {}),
      days: record.days,
      months: record.months,
      accountType: String(record.accountType),
      paymentLedgerDimension: record.paymentLedgerDimension
        ? String(record.paymentLedgerDimension)
        : '',
    }),
    setValues: (record, values) => {
      const accountType = Number(values.accountType ?? record.accountType);
      return {
        ...record,
        source: term
          ? paymentTermSource(record.source, values)
          : kind === 'methods'
            ? customerPaymentMethodSource(record.source, values)
            : record.source,
        days: Number(values.days),
        months: Number(values.months),
        accountType,
        // A payment account of the other type no longer applies.
        paymentLedgerDimension:
          accountType === record.accountType ? Number(values.paymentLedgerDimension || 0) : 0,
      };
    },
    headerFields: [
      {
        id: 'code',
        width: term ? 184 : 134,
        label: codeLabel,
        getValue: (record) => record.code,
        setValue: (record, value) => ({ ...record, code: String(value) }),
      },
      {
        id: 'description',
        width: 184,
        label: descriptionLabel,
        getValue: (record) => record.description,
        setValue: (record, value) => ({ ...record, description: String(value) }),
      },
      ...(kind === 'methods' ? customerPaymentMethodHeaders(t) : []),
    ],
    sections: ({ record }) =>
      term
        ? paymentTermSections(t, Number(record.source.paymMethod ?? 0))
        : [
            {
              id: 'general',
              title: t(term ? 'paymentTerms.sections.setup' : 'paymentMethods.sections.general'),
              gridTemplateColumns: 'repeat(5, minmax(184px, 184px))',
              columnGap: '41px',
              groups: [
                ...(kind === 'methods'
                  ? [
                      {
                        id: 'file',
                        title: t('paymentMethods.groups.file'),
                        fields: [
                          {
                            name: 'lastSequenceNumber',
                            label: t('paymentMethods.fields.lastFileNumber'),
                            type: 'number' as const,
                            width: 86,
                            disabled: true,
                          },
                          {
                            name: 'lastSequenceNumToday',
                            label: t('paymentMethods.fields.today'),
                            type: 'number' as const,
                            width: 86,
                            disabled: true,
                          },
                          {
                            name: 'lastSequenceNumDate',
                            label: t('paymentMethods.fields.date'),
                            type: 'date' as const,
                            width: 134,
                            disabled: true,
                          },
                        ],
                      },
                    ]
                  : [
                      {
                        id: 'period',
                        fields: [
                          ...(term
                            ? [
                                {
                                  name: 'months',
                                  label: t('paymentTerms.fields.months'),
                                  type: 'number' as const,
                                },
                              ]
                            : []),
                          {
                            name: 'days',
                            label: t(
                              term
                                ? 'paymentTerms.fields.days'
                                : 'paymentMethods.fields.gracePeriod'
                            ),
                            type: 'number' as const,
                          },
                        ],
                      },
                    ]),
                ...(term
                  ? []
                  : [
                      {
                        id: 'payment-account',
                        title: t('paymentMethods.groups.posting'),
                        fields: [
                          {
                            name: 'accountType',
                            label: t('paymentMethods.fields.accountType', 'Account type'),
                            type: 'select' as const,
                            options: [
                              {
                                value: String(LEDGER_JOURNAL_AC_TYPE.Ledger),
                                label: t('paymentMethods.accountTypes.ledger', 'Ledger'),
                              },
                              {
                                value: String(LEDGER_JOURNAL_AC_TYPE.Bank),
                                label: t('paymentMethods.accountTypes.bank', 'Bank'),
                              },
                            ],
                          },
                          {
                            name: 'paymentLedgerDimension',
                            label: t('paymentMethods.fields.paymentAccount', 'Payment account'),
                            type: 'select' as const,
                            masterRoute: GENERAL_LEDGER_ROUTE_PATHS.MAIN_ACCOUNTS,
                            options: (paymentAccounts.data ?? [])
                              .filter((account) => account.accountType === record.accountType)
                              .map((account) => ({
                                value: String(account.id),
                                label: account.name
                                  ? `${account.code} - ${account.name}`
                                  : account.code,
                              })),
                          },
                        ],
                      },
                    ]),
                ...(kind === 'methods'
                  ? [
                      {
                        id: 'bridging',
                        fields: [
                          {
                            name: 'bridgingAccountByBank',
                            label: t('paymentMethods.fields.bridgingByBank'),
                            type: 'boolean' as const,
                          },
                        ],
                      },
                      {
                        id: 'sepa',
                        title: 'SEPA',
                        fields: [
                          {
                            name: 'isSepa',
                            label: t('paymentMethods.fields.requireMandate'),
                            type: 'boolean' as const,
                          },
                          {
                            name: 'typeOfDraft',
                            label: t('paymentMethods.fields.draftType'),
                            type: 'select' as const,
                            options: [
                              'noDraft',
                              'noAcceptance',
                              'acceptance',
                              'promissory',
                              'bankAcceptance',
                            ].map((key, value) => ({
                              value: String(value),
                              label: t(`paymentMethods.enumLabels.${key}`),
                            })),
                          },
                        ],
                      },
                      {
                        id: 'directDebit',
                        title: t(
                          'paymentMethods.groups.electronicPaymentProcessing',
                          'Electronic payment processing'
                        ),
                        fields: [
                          {
                            name: 'directDebit',
                            label: t('paymentMethods.fields.directDebit'),
                            type: 'boolean' as const,
                          },
                        ],
                      },
                    ]
                  : []),
              ],
            },
            ...(kind === 'methods'
              ? [
                  {
                    id: 'fileFormats',
                    title: t('paymentMethods.sections.fileFormats'),
                    defaultExpanded: false,
                    gridTemplateColumns: 'repeat(2, minmax(184px, 184px))',
                    columnGap: '41px',
                    groups: [
                      {
                        id: 'export',
                        fields: [
                          {
                            name: 'useGerConfiguration',
                            label: t('paymentMethods.fields.genericExport'),
                            type: 'boolean' as const,
                          },
                        ],
                      },
                      {
                        id: 'import',
                        fields: [
                          {
                            name: 'useGerImport',
                            label: t('paymentMethods.fields.genericImport'),
                            type: 'boolean' as const,
                          },
                        ],
                      },
                    ],
                  },
                ]
              : []),
          ],
    matchesSearch: (record, query) =>
      (record.code + ' ' + record.description)
        .toLocaleLowerCase()
        .includes(query.toLocaleLowerCase()),
    validate: (record) => ({
      ...(!record.code.trim() ? { code: t('validation.required', { field: codeLabel }) } : {}),
      ...(!record.description.trim()
        ? { description: t('validation.required', { field: descriptionLabel }) }
        : {}),
      ...(!Number.isInteger(record.days)
        ? { days: t('validation.invalidNumber', 'Enter a whole number.') }
        : {}),
      ...(term && !Number.isInteger(record.months)
        ? { months: t('validation.invalidNumber', 'Enter a whole number.') }
        : {}),
    }),
    permissions: term
      ? {
          view: PERMISSIONS.PAYMENT_TERM_VIEW,
          create: PERMISSIONS.PAYMENT_TERM_CREATE,
          edit: PERMISSIONS.PAYMENT_TERM_EDIT,
          delete: PERMISSIONS.PAYMENT_TERM_DELETE,
        }
      : kind === 'vendorMethods'
        ? {
            view: PERMISSIONS.VENDOR_PAYMENT_METHOD_VIEW,
            create: PERMISSIONS.VENDOR_PAYMENT_METHOD_CREATE,
            edit: PERMISSIONS.VENDOR_PAYMENT_METHOD_EDIT,
            delete: PERMISSIONS.VENDOR_PAYMENT_METHOD_DELETE,
          }
        : {
            view: PERMISSIONS.PAYMENT_METHOD_VIEW,
            create: PERMISSIONS.PAYMENT_METHOD_CREATE,
            edit: PERMISSIONS.PAYMENT_METHOD_EDIT,
            delete: PERMISSIONS.PAYMENT_METHOD_DELETE,
          },
    presentation: { mode: 'list', listInitiallyVisible: !compact },
  };
  return (
    <ListDetailsPage
      key={kind + ':' + company}
      variant="enterprise"
      title={t(
        term
          ? 'pages.paymentTerms.title'
          : kind === 'vendorMethods'
            ? 'pages.vendorPaymentMethods.title'
            : 'pages.paymentMethods.title',
        {
          defaultValue:
            kind === 'vendorMethods'
              ? 'Vendor methods of payment'
              : term
                ? 'Terms of payment'
                : 'Methods of payment - customers',
        }
      )}
      config={config}
    />
  );
}
