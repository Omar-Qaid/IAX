import React from 'react';
import { Box, Typography } from '@mui/material';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import { ListInfoValue } from '@patterns/simple-list/ListInfoValue';
import type { ColumnDef } from '@shared/components/data-grid/types';
import type { PartyStatistics, PartyStatisticsPeriod } from '@shared/components/party-statistics';

type Row = PartyStatisticsPeriod & { id: string };

export interface PartyStatisticsPageProps {
  statistics: PartyStatistics | undefined;
  loading: boolean;
  error?: string | null;
  refresh: () => void;
}

/**
 * Shared read-only layout of D365 customer/vendor Statistics: the last invoice, last payment and
 * general figures above the Period statistics grid. Feature pages own the query and permissions.
 */
export function PartyStatisticsPage({
  statistics,
  loading,
  error,
  refresh,
}: PartyStatisticsPageProps): React.ReactElement {
  const { t, isRtl } = useAppTranslation();
  const locale = isRtl ? 'ar-SA' : 'en-US';
  const money = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const day = (value: string | null | undefined) => (value ? value.slice(0, 10) : '');
  const stamp = (value: string | null | undefined) =>
    value
      ? new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'medium' }).format(
          new Date(value)
        )
      : '';
  const label = (key: string) => t(`partyStatistics.fields.${key}`);
  const empty = '';

  const groups: { id: string; fields: { id: string; value: string }[] }[] = statistics
    ? [
        {
          id: 'invoice',
          fields: [
            { id: 'lastInvoiceDate', value: day(statistics.lastInvoiceDate) },
            { id: 'lastInvoice', value: statistics.lastInvoice },
            { id: 'lastInvoiceAmount', value: money.format(statistics.lastInvoiceAmount) },
          ],
        },
        {
          id: 'payment',
          fields: [
            { id: 'lastPaymentDate', value: day(statistics.lastPaymentDate) },
            { id: 'lastPaymentNumber', value: statistics.lastPaymentNumber },
            { id: 'lastPaymentAmount', value: money.format(statistics.lastPaymentAmount) },
          ],
        },
        {
          id: 'general',
          fields: [
            { id: 'created', value: stamp(statistics.created) },
            { id: 'modified', value: stamp(statistics.modified) },
            { id: 'highestBalance', value: money.format(statistics.highestBalance) },
            { id: 'averageInvoice', value: money.format(statistics.averageInvoice) },
          ],
        },
      ]
    : [];

  const columns: ColumnDef<Row>[] = [
    {
      field: 'startDate',
      headerName: t('partyStatistics.columns.startDate'),
      width: 130,
      valueGetter: ({ row }) => day(row.startDate),
    },
    {
      field: 'endDate',
      headerName: t('partyStatistics.columns.endDate'),
      width: 130,
      valueGetter: ({ row }) => day(row.endDate),
    },
    {
      field: 'invoices',
      headerName: t('partyStatistics.columns.invoices'),
      width: 100,
      align: 'right',
    },
    {
      field: 'invoiceTotal',
      headerName: t('partyStatistics.columns.total'),
      width: 130,
      align: 'right',
      renderCell: ({ row }) => whole.format(row.invoiceTotal),
    },
    {
      field: 'payments',
      headerName: t('partyStatistics.columns.payments'),
      width: 100,
      align: 'right',
    },
    {
      field: 'paymentTotal',
      headerName: t('partyStatistics.columns.total'),
      width: 130,
      align: 'right',
      renderCell: ({ row }) => whole.format(row.paymentTotal),
    },
    {
      field: 'daysPayments',
      headerName: t('partyStatistics.columns.daysPayments'),
      width: 130,
      align: 'right',
    },
  ];
  const rows = (statistics?.periods ?? []).map((row) => ({ ...row, id: row.period }));
  const subject = statistics ? `${statistics.accountNum} : ${statistics.name}` : '';

  return (
    <SimpleListPage<Row>
      title={t('partyStatistics.title')}
      enterpriseConfig={{ readOnly: true, contextLabel: subject || t('partyStatistics.title') }}
      columns={columns}
      dataSource={{ type: 'controlled', rows, refresh }}
      loading={loading}
      error={error}
      onRetry={refresh}
      dataGridProps={{ storageKey: 'party-statistics.periods', selectionMode: 'single' }}
      filterBar={
        <Box
          sx={{
            mx: { xs: 1, sm: 2.5 },
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
            gap: 3,
          }}
        >
          {groups.map((group) => (
            <Box key={group.id} sx={{ display: 'grid', alignContent: 'start', gap: 0.75 }}>
              <Typography
                variant="overline"
                sx={{ fontSize: 10, fontWeight: 700, lineHeight: 1.5 }}
              >
                {t(`partyStatistics.groups.${group.id}`)}
              </Typography>
              {group.fields.map((field) => (
                <Box key={field.id}>
                  <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>
                    {label(field.id)}
                  </Typography>
                  <ListInfoValue value={field.value} empty={empty} />
                </Box>
              ))}
            </Box>
          ))}
          <Typography variant="subtitle2" sx={{ gridColumn: '1 / -1', fontWeight: 600, mt: 1 }}>
            {t('partyStatistics.periodStatistics')}
          </Typography>
        </Box>
      }
    />
  );
}
