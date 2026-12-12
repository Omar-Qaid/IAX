import React from 'react';
import { Alert, Box, Button, CircularProgress, MenuItem, TextField } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type {
  EnterpriseListDetailsConfig,
  ListDetailsHeaderField,
} from '@patterns/list-details/types';
import { PageEditSessionContext } from '@shared/components/data-grid/PageEditSession';
import { LookupField } from '@shared/components/lookups/LookupField';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { currencyApi } from '../../currency/api/currencyApi';
import { FOUNDATION_ROUTE_PATHS } from '../../routes/foundationRoutePaths';
import { exchangeRateTypeApi, type ExchangeRateTypeRecord } from '../api/exchangeRateTypeApi';
import { exchangeRatePairApi as api, type ExchangeRatePair } from '../api/exchangeRateApi';
import { ExchangeRateLines } from '../components/ExchangeRateLines';

function RateTypeSelect({
  value,
  types,
  onChange,
}: {
  value: number;
  types: ExchangeRateTypeRecord[];
  onChange: (value: number) => void;
}) {
  const { t } = useAppTranslation();
  const session = React.useContext(PageEditSessionContext);
  return (
    <Box sx={{ px: 1, pb: 1 }}>
      <TextField
        select
        size="small"
        variant="standard"
        label={t('exchangeRates.fields.type')}
        value={value}
        disabled={session?.editing || session?.saving}
        onChange={(event) => onChange(Number(event.target.value))}
        sx={{ width: 184 }}
      >
        {types.map((type) => (
          <MenuItem key={type.recId} value={type.recId}>
            {type.type}
          </MenuItem>
        ))}
      </TextField>
    </Box>
  );
}

export function ExchangeRatePage(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  return <CompanyExchangeRates key={company} company={company} />;
}

function CompanyExchangeRates({ company }: { company: string }) {
  const { t, currentLanguage } = useAppTranslation();
  const [searchParams] = useSearchParams();
  const [selectedType, setSelectedType] = React.useState(Number(searchParams.get('type')) || 0);
  const types = useQuery({
    queryKey: ['foundation', 'exchange-rate-types', company],
    queryFn: ({ signal }) => exchangeRateTypeApi.list(signal),
  });
  const currencies = useQuery({
    queryKey: ['foundation', 'exchange-rate-currencies', company],
    queryFn: ({ signal }) => currencyApi.list(signal),
  });
  const typeId = types.data?.some((type) => type.recId === selectedType)
    ? selectedType
    : (types.data?.[0]?.recId ?? 0);
  const label = (name: string) => t(`exchangeRates.fields.${name}`);
  const headerField = (
    id: 'fromCurrencyCode' | 'toCurrencyCode',
    labelKey: string
  ): ListDetailsHeaderField<ExchangeRatePair> => ({
    id,
    label: label(labelKey),
    width: 184,
    masterRoute: FOUNDATION_ROUTE_PATHS.CURRENCIES,
    getValue: (record) => record[id],
    setValue: (record, value) => ({ ...record, [id]: String(value) }),
    disabledWhen: (record) => record.recId > 0,
    renderOwnLabel: true,
    render: ({ value, disabled, onChange }) => (
      <LookupField
        name={id}
        label={label(labelKey)}
        value={String(value ?? '')}
        options={(currencies.data ?? []).map((currency) => ({
          id: currency.currencyCode,
          code: currency.currencyCode,
          name: currency.txt,
        }))}
        displayMode="select"
        searchable
        sideMode="client"
        lazyLoading={false}
        variant="standard"
        fullWidth
        masterRoute={FOUNDATION_ROUTE_PATHS.CURRENCIES}
        previewEntity="currency"
        loading={currencies.isFetching}
        disabled={disabled || currencies.isPending || currencies.isError}
        error={currencies.isError}
        helperText={currencies.error?.message}
        onChange={(next) => onChange(next == null ? '' : String(next))}
      />
    ),
  });
  const columns: ColumnDef<ExchangeRatePair>[] = [
    {
      field: 'fromCurrencyCode',
      headerName: 'exchangeRates.fields.fromCurrency',
      width: 122,
      pinned: 'left',
      preview: { entity: 'currency' },
    },
    {
      field: 'toCurrencyCode',
      headerName: 'exchangeRates.fields.toCurrency',
      width: 94,
      preview: { entity: 'currency' },
    },
    {
      field: 'exchangeRateDisplayFactor',
      headerName: 'exchangeRates.fields.conversionFactor',
      minWidth: 132,
      flex: 1,
    },
  ];
  const config: EnterpriseListDetailsConfig<ExchangeRatePair> = {
    recordTableName: 'ExchangeRateCurrencyPair',
    getAuditRecordId: (record) => record.recId,
    dataSource: {
      type: 'remote',
      key: `exchange-rate-pairs:${company}:${typeId}`,
      load: async (signal) =>
        (await api.list(signal)).filter((pair) => pair.exchangeRateType === typeId),
      create: api.create,
      update: api.update,
      delete: api.delete,
    },
    createRecord: () => ({
      id: `new-${crypto.randomUUID()}`,
      recId: 0,
      exchangeRateType: typeId,
      fromCurrencyCode: '',
      toCurrencyCode: '',
      exchangeRateDisplayFactor: 1,
    }),
    getPrimaryText: (record) => record.fromCurrencyCode,
    getSecondaryText: (record) => record.toCurrencyCode,
    matchesSearch: (record, query) =>
      `${record.fromCurrencyCode} ${record.toCurrencyCode}`
        .toLocaleLowerCase(currentLanguage.code)
        .includes(query.toLocaleLowerCase(currentLanguage.code)),
    getValues: () => ({}),
    setValues: (record) => record,
    headerFields: [
      headerField('fromCurrencyCode', 'fromCurrency'),
      headerField('toCurrencyCode', 'toCurrency'),
      {
        id: 'exchangeRateDisplayFactor',
        label: label('conversionFactor'),
        type: 'select',
        width: 184,
        options: [1, 10, 100, 1000, 10000].map((value) => ({
          value: String(value),
          label: String(value),
        })),
        getValue: (record) => String(record.exchangeRateDisplayFactor),
        setValue: (record, value) => ({ ...record, exchangeRateDisplayFactor: Number(value) }),
      },
    ],
    sections: ({ record }) => [
      {
        id: 'exchangeRates',
        title: t('exchangeRates.sections.addRemove'),
        content: <ExchangeRateLines key={`${company}:${record.recId}`} pair={record} />,
      },
    ],
    presentation: {
      mode: 'grid',
      columns,
      storageKey: 'foundation.exchange-rates.pairs',
      listWidth: 370,
      headerMaxWidth: 590,
      masterRowHeight: 31,
      masterHeaderHeight: 31,
      headerContent: (
        <RateTypeSelect value={typeId} types={types.data ?? []} onChange={setSelectedType} />
      ),
    },
    permissions: {
      view: PERMISSIONS.CURRENCY_VIEW,
      create: PERMISSIONS.CURRENCY_MANAGE,
      edit: PERMISSIONS.CURRENCY_MANAGE,
      delete: PERMISSIONS.CURRENCY_MANAGE,
    },
    validate: (record) => ({
      ...(!record.fromCurrencyCode
        ? { fromCurrencyCode: t('validation.required', { field: label('fromCurrency') }) }
        : {}),
      ...(!record.toCurrencyCode
        ? { toCurrencyCode: t('validation.required', { field: label('toCurrency') }) }
        : {}),
      ...(record.fromCurrencyCode && record.fromCurrencyCode === record.toCurrencyCode
        ? { toCurrencyCode: t('exchangeRates.validation.differentCurrencies') }
        : {}),
    }),
  };
  if (types.isPending) return <CircularProgress size={22} />;
  if (types.isError)
    return (
      <Alert
        severity="error"
        action={<Button onClick={() => void types.refetch()}>{t('actions.refresh')}</Button>}
      >
        {types.error.message}
      </Alert>
    );
  if (!typeId) return <Alert severity="info">{t('exchangeRates.createTypeFirst')}</Alert>;
  return (
    <ListDetailsPage
      key={`${company}:${typeId}`}
      variant="enterprise"
      title={t('pages.exchangeRates.title')}
      config={config}
    />
  );
}
