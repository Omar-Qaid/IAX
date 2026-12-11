import { GENERAL_LEDGER_ROUTE_PATHS } from '@modules/finance/general-ledger/routes/generalLedgerRoutePaths';
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useMediaQuery, useTheme } from '@mui/material';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { ledgerJournalApiFor } from '@modules/finance/general-ledger/journal/api/ledgerJournalApi';
import { LEDGER_JOURNAL_AC_TYPE } from '@modules/finance/general-ledger/journal/ledgerJournalAccountType';
import { cashDiscountApi, type CashDiscountRecord } from '../api/cashDiscountApi';

export function CashDiscountPage(): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const compact = useMediaQuery(useTheme().breakpoints.down('md'));
  const accounts = useQuery({
    queryKey: ['cash-discount-accounts', company],
    queryFn: ({ signal }) => ledgerJournalApiFor(0).offsets(signal),
  });
  const field = (name: string) => t(`cashDiscounts.${name}`);
  const config: EnterpriseListDetailsConfig<CashDiscountRecord> = {
    recordTableName: 'CashDisc',
    getAuditRecordId: (record) => record.recId,
    dataSource: {
      type: 'remote',
      key: `cash-discounts:${company}`,
      ...cashDiscountApi,
      load: cashDiscountApi.list,
    },
    createRecord: () => ({
      id: `new-${crypto.randomUUID()}`,
      recId: 0,
      cashDiscCode: '',
      description: '',
      numOfMonths: 0,
      numOfDays: 0,
      discPct: 0,
      cashDiscLedgerDimension: 0,
      source: {},
    }),
    getPrimaryText: (record) => record.cashDiscCode,
    getSecondaryText: (record) => record.description,
    matchesSearch: (record, query) =>
      `${record.cashDiscCode} ${record.description}`
        .toLocaleLowerCase()
        .includes(query.toLocaleLowerCase()),
    headerFields: [
      {
        id: 'cashDiscCode',
        label: field('code'),
        width: 86,
        getValue: (record) => record.cashDiscCode,
        setValue: (record, value) => ({ ...record, cashDiscCode: String(value) }),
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
      numOfMonths: record.numOfMonths,
      numOfDays: record.numOfDays,
      discPct: record.discPct,
      cashDiscLedgerDimension: record.cashDiscLedgerDimension
        ? String(record.cashDiscLedgerDimension)
        : '',
    }),
    setValues: (record, values) => ({
      ...record,
      numOfMonths: Number(values.numOfMonths),
      numOfDays: Number(values.numOfDays),
      discPct: Number(values.discPct),
      cashDiscLedgerDimension: Number(values.cashDiscLedgerDimension || 0),
    }),
    sections: [
      {
        id: 'setup',
        title: t('paymentTerms.sections.setup'),
        gridTemplateColumns: 'repeat(2, minmax(184px, 184px))',
        columnGap: '41px',
        groups: [
          {
            id: 'principle',
            title: field('principle'),
            fields: [
              {
                name: 'numOfMonths',
                label: t('paymentTerms.fields.months'),
                type: 'number',
                width: 86,
              },
              {
                name: 'numOfDays',
                label: t('paymentTerms.fields.days'),
                type: 'number',
                width: 86,
              },
              { name: 'discPct', label: field('percentage'), type: 'number', width: 86 },
            ],
          },
          {
            id: 'posting',
            title: t('paymentMethods.groups.posting'),
            fields: [
              {
                name: 'cashDiscLedgerDimension',
                label: field('account'),
                type: 'select',
                masterRoute: GENERAL_LEDGER_ROUTE_PATHS.MAIN_ACCOUNTS,
                width: 184,
                options: [
                  { value: '', label: t('common.none', 'None') },
                  ...(accounts.data ?? [])
                    .filter((account) => account.accountType === LEDGER_JOURNAL_AC_TYPE.Ledger)
                    .map((account) => ({
                      value: String(account.id),
                      label: account.name ? `${account.code} - ${account.name}` : account.code,
                    })),
                ],
              },
            ],
          },
        ],
      },
    ],
    validate: (record) => ({
      ...(!record.cashDiscCode.trim()
        ? { cashDiscCode: t('validation.required', { field: field('code') }) }
        : {}),
      ...(!Number.isFinite(record.discPct) || record.discPct < 0 || record.discPct > 100
        ? { discPct: field('percentageRange') }
        : {}),
      ...(!Number.isInteger(record.numOfMonths) || record.numOfMonths < 0
        ? { numOfMonths: field('nonNegativePeriod') }
        : {}),
      ...(!Number.isInteger(record.numOfDays) || record.numOfDays < 0
        ? { numOfDays: field('nonNegativePeriod') }
        : {}),
    }),
    permissions: {
      view: PERMISSIONS.PAYMENT_TERM_VIEW,
      create: PERMISSIONS.PAYMENT_TERM_CREATE,
      edit: PERMISSIONS.PAYMENT_TERM_EDIT,
      delete: PERMISSIONS.PAYMENT_TERM_DELETE,
    },
    presentation: { mode: 'list', listInitiallyVisible: !compact },
  };
  return (
    <ListDetailsPage key={company} variant="enterprise" title={field('title')} config={config} />
  );
}
