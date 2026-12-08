import React from 'react';
import { Box, Stack, TextField, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import { FastTab } from '@shared/components/fast-tabs/FastTab';
import { FastTabs } from '@shared/components/fast-tabs/FastTabs';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { ACCOUNTS_RECEIVABLE_ROUTE_PATHS } from '../../routes/accountsReceivableRoutePaths';
import { salesLineBackOrderApi, type SalesLineBackOrderRecord } from '../api/salesLineBackOrderApi';

type Row = Omit<SalesLineBackOrderRecord, 'id'> & { id: string };

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/**
 * D365 Accounts receivable > Orders > Backorder lines (SalesLineBackOrder): open sales lines whose
 * requested ship date is on or before the backorder date and that still have quantity to deliver.
 * Opened for one customer from the customer's Sell ribbon (?custAccount=). Read only.
 */
export function SalesLineBackOrderPage(): React.ReactElement {
  const { t, isRtl } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const [searchParams] = useSearchParams();
  const custAccount = searchParams.get('custAccount');
  const [backorderDate, setBackorderDate] = React.useState(today);
  const label = (key: string) => t(`salesLineBackOrder.${key}`);
  const query = useQuery({
    queryKey: ['sales-line-backorder', company, backorderDate, custAccount],
    queryFn: ({ signal }) => salesLineBackOrderApi.load(backorderDate, custAccount, signal),
    enabled: Boolean(company && backorderDate),
  });
  const number = new Intl.NumberFormat(isRtl ? 'ar-SA' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const date = (value: string | null) => (value ? value.slice(0, 10) : '');
  const link = (to: string, text: string) => (
    <Box component={RouterLink} to={to} sx={{ color: 'primary.main', textDecoration: 'none' }}>
      {text}
    </Box>
  );
  const rows: Row[] = (query.data ?? []).map((x) => ({ ...x, id: String(x.id) }));
  const columns: ColumnDef<Row>[] = [
    {
      field: 'requestedShipDate',
      headerName: label('requestedShipDate'),
      width: 140,
      valueGetter: ({ row }) => date(row.requestedShipDate),
    },
    {
      field: 'confirmedShipDate',
      headerName: label('confirmedShipDate'),
      width: 140,
      valueGetter: ({ row }) => date(row.confirmedShipDate),
    },
    {
      field: 'custAccount',
      headerName: label('customer'),
      width: 130,
      renderCell: ({ row }) =>
        link(
          ACCOUNTS_RECEIVABLE_ROUTE_PATHS.CUSTOMER_DETAILS.replace(
            ':customerId',
            encodeURIComponent(row.custAccount)
          ),
          row.custAccount
        ),
    },
    {
      field: 'salesId',
      headerName: label('salesOrder'),
      width: 140,
      renderCell: ({ row }) =>
        link(
          ACCOUNTS_RECEIVABLE_ROUTE_PATHS.SALES_ORDER_DETAILS.replace(
            ':salesOrderId',
            encodeURIComponent(row.salesId)
          ),
          row.salesId
        ),
    },
    {
      field: 'itemId',
      preview: { entity: 'releasedProduct' },
      headerName: label('itemNumber'),
      width: 140,
    },
    { field: 'salesCategory', headerName: label('salesCategory'), width: 160 },
    {
      field: 'inventSiteId',
      preview: { entity: 'inventSite' },
      headerName: label('site'),
      width: 110,
    },
    {
      field: 'inventLocationId',
      preview: { entity: 'inventLocation' },
      headerName: label('warehouse'),
      width: 110,
    },
    { field: 'inventBatchId', headerName: label('batchNumber'), width: 130 },
    {
      field: 'quantity',
      headerName: label('quantity'),
      width: 110,
      align: 'right',
      aggregate: 'sum',
      renderCell: ({ row }) => number.format(row.quantity),
    },
    { field: 'salesUnit', headerName: label('unit'), width: 80 },
  ];

  const field = (name: string, value: React.ReactNode) => (
    <Box key={name} sx={{ minWidth: 120 }}>
      <Typography sx={{ fontSize: 11, color: 'text.secondary', mb: 0.25 }}>{name}</Typography>
      <Box
        sx={{
          minHeight: 24,
          borderBottom: '1px solid',
          borderColor: 'divider',
          fontSize: 13,
          py: 0.25,
        }}
      >
        {value}
      </Box>
    </Box>
  );
  const group = (title: string, children: React.ReactNode) => (
    <Stack spacing={1.25} sx={{ minWidth: 200 }}>
      <Typography sx={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>
        {title}
      </Typography>
      {children}
    </Stack>
  );
  const qty = (value: number | undefined) => (value ? number.format(value) : '');

  return (
    <SimpleListPage<Row>
      title={label('title')}
      enterpriseConfig={{ readOnly: true, contextLabel: label('title') }}
      columns={columns}
      dataSource={{
        type: 'controlled',
        rows,
        refresh: () => void query.refetch(),
      }}
      loading={query.isFetching}
      error={query.isError ? query.error.message : null}
      onRetry={() => void query.refetch()}
      gridHeight={320}
      dataGridProps={{ storageKey: 'accounts-receivable.backorder-lines', selectionMode: 'single' }}
      filterBar={
        <Box sx={{ mx: { xs: 1, sm: 2.5 }, mb: 1 }}>
          <TextField
            type="date"
            size="small"
            label={label('backorderDate')}
            value={backorderDate}
            onChange={(event) => setBackorderDate(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ width: 180 }}
          />
        </Box>
      }
      belowGridContent={(row) => (
        <FastTabs>
          <FastTab id="quantity" title={label('quantityTab')} defaultExpanded>
            <Stack
              direction="row"
              spacing={2}
              sx={{ flexWrap: 'wrap', rowGap: 1.5, alignItems: 'flex-end' }}
            >
              <Typography
                sx={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', pb: 0.5 }}
              >
                {label('salesQuantity')}
              </Typography>
              {field(label('unit'), row?.salesUnit ?? '')}
              {field(label('delivered'), qty(row?.delivered))}
              {field(label('invoiced'), qty(row?.invoiced))}
              {field(label('invoiceRemainder'), qty(row?.invoiceRemainder))}
              {field(label('deliverRemainder'), qty(row?.deliverRemainder))}
              {field(label('picked'), qty(row?.picked))}
              {field(label('physicalReserved'), qty(row?.physicalReserved))}
              {field(label('onOrder'), qty(row?.onOrder))}
            </Stack>
          </FastTab>
          <FastTab
            id="sales-order"
            title={label('salesOrderTab')}
            summary={row?.customerName}
            defaultExpanded
          >
            <Stack direction="row" spacing={6} sx={{ flexWrap: 'wrap', rowGap: 2 }}>
              {group(label('customerGroup'), [
                field(label('customerAccount'), row?.custAccount ?? ''),
                field(label('customerName'), row?.customerName ?? ''),
                field(label('contact'), row?.contactPersonId ?? ''),
              ])}
              {group(' ', [
                field(label('telephone'), row?.telephone ?? ''),
                field(label('email'), row?.email ?? ''),
              ])}
              {group(label('statusGroup'), [
                field(
                  label('orderType'),
                  row?.salesType
                    ? t(`salesLineBackOrder.salesTypes.${row.salesType}`, row.salesType)
                    : ''
                ),
                field(
                  label('status'),
                  row
                    ? t(`salesLineBackOrder.salesStatuses.${row.salesStatus}`, row.salesStatus)
                    : ''
                ),
              ])}
              {group(' ', [
                field(
                  label('documentStatus'),
                  row
                    ? t(
                        `salesLineBackOrder.documentStatuses.${row.documentStatus}`,
                        row.documentStatus
                      )
                    : ''
                ),
                field(label('deadline'), date(row?.deadline ?? null)),
              ])}
            </Stack>
          </FastTab>
        </FastTabs>
      )}
    />
  );
}
