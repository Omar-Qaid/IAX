import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { currencyApi } from '@modules/finance/foundation/currency/api/currencyApi';
import { mainAccountApi } from '../../main-account/api/mainAccountApi';
import { ledgerApi, type LedgerGainLossAccountRecord } from '../api/ledgerApi';
import { GainLossAccountsGrid } from '../components/GainLossAccountsGrid';

interface CurrencyAccountsRow {
  id: string;
  recId: number;
  currencyCode: string;
  name: string;
  gainLossAccounts: LedgerGainLossAccountRecord[];
}

async function loadCurrencyAccounts(signal: AbortSignal): Promise<CurrencyAccountsRow[]> {
  const currencies = await currencyApi.list(signal);
  return Promise.all(
    currencies.map(async (currency) => ({
      id: currency.currencyCode,
      recId: currency.recId,
      currencyCode: currency.currencyCode,
      name: currency.txt,
      gainLossAccounts: await ledgerApi.currencyGainLossAccounts(currency.currencyCode, signal),
    }))
  );
}

/**
 * D365 General ledger > Currencies > Currency revaluation accounts (CurrencyLedgerGainLossAccount):
 * per currency, the gain and loss accounts of the company ledger. Posting reads these first and
 * falls back to the Ledger form's accounts for a posting type left empty.
 */
export function CurrencyRevaluationAccountsPage(): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const label = (key: string, fallback: string) =>
    t(`currencyRevaluationAccounts.${key}`, fallback);
  const ledger = useQuery({
    queryKey: ['general-ledger', 'ledger', company],
    queryFn: ({ signal }) => ledgerApi.current(signal),
  }).data;
  const mainAccounts =
    useQuery({
      queryKey: ['general-ledger', 'ledger-lookup', 'main-accounts', company],
      queryFn: ({ signal }) => mainAccountApi.list(signal),
    }).data ?? [];

  const config = useMemo<EnterpriseListDetailsConfig<CurrencyAccountsRow>>(
    () => ({
      recordTableName: 'CurrencyLedgerGainLossAccount',
      getAuditRecordId: (x) => x.recId,
      permissions: { view: PERMISSIONS.LEDGER_VIEW, edit: PERMISSIONS.LEDGER_EDIT },
      dataSource: {
        type: 'remote',
        key: `currency-revaluation-accounts-${company}`,
        load: loadCurrencyAccounts,
        create: () =>
          Promise.reject(
            new Error(
              label('createdInCurrencies', 'Currencies are created in the Currencies form.')
            )
          ),
        update: async (x) => ({
          ...x,
          gainLossAccounts: await ledgerApi.saveCurrencyGainLossAccounts(
            x.currencyCode,
            x.gainLossAccounts.map(({ accountType, mainAccountId }) => ({
              accountType,
              mainAccountId,
            }))
          ),
        }),
      },
      createRecord: () => ({
        id: 'new',
        recId: 0,
        currencyCode: '',
        name: '',
        gainLossAccounts: [],
      }),
      getPrimaryText: (x) => x.currencyCode,
      getSecondaryText: (x) => x.name,
      getValues: () => ({ ledger: ledger?.name ?? '' }),
      setValues: (x) => x,
      headerFields: [
        {
          id: 'currencyCode',
          width: 90,
          label: label('currency', 'Currency'),
          type: 'display',
          disabled: true,
          getValue: (x) => x.currencyCode,
          setValue: (x) => x,
        },
        {
          id: 'name',
          width: 180,
          label: label('name', 'Name'),
          type: 'display',
          disabled: true,
          getValue: (x) => x.name,
          setValue: (x) => x,
        },
      ],
      sections: ({ record, editing, onRecordChange }) => [
        {
          id: 'general',
          title: t('common.general', 'General'),
          defaultExpanded: true,
          groups: [
            {
              id: 'ledger',
              fields: [
                {
                  name: 'ledger',
                  label: label('ledger', 'Ledger'),
                  type: 'display',
                  disabled: true,
                },
              ],
            },
          ],
          content: (
            <GainLossAccountsGrid
              rows={record.gainLossAccounts}
              editing={editing}
              mainAccounts={mainAccounts}
              onChange={(gainLossAccounts) => onRecordChange({ ...record, gainLossAccounts })}
              storageKey="general-ledger.currency-revaluation-accounts"
            />
          ),
        },
      ],
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [company, ledger?.name, mainAccounts, t]
  );

  return (
    <ListDetailsPage
      variant="enterprise"
      title={label('title', 'Currency revaluation accounts')}
      config={config}
    />
  );
}
