import React from 'react';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import { Alert, Box, Radio, Tab, Tabs, Typography } from '@mui/material';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { ActionPane } from '@shared/components/action-pane/ActionPane';
import { ActionPaneBackButton } from '@shared/components/action-pane/ActionPaneBackButton';
import { ActionPaneButton } from '@shared/components/action-pane/ActionPaneButton';
import { ActionPaneGroup } from '@shared/components/action-pane/ActionPaneGroup';
import { OptionsMenu } from '@shared/components/action-pane/OptionsMenu';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { EditableViewField } from '@shared/components/fields/EditableViewField';
import { localizedName } from '@shared/utilities/localizedName';
import type { PartyOpenBalanceCurrency } from '@modules/Shared/open-balance-currency/types';

interface BalanceRow {
  id: string;
  description: string;
  currency: string;
  amountCur?: number | null;
  amountMst?: number | null;
  amountReporting?: number | null;
}

export interface CustomerBalancePageProps {
  balance: PartyOpenBalanceCurrency;
  relatedBalance: number | null;
  relatedUnavailable?: boolean;
  refreshing?: boolean;
  onBack: () => void;
  onRefresh: () => void;
  onOpenTransactions: () => void;
  onDetails: () => void;
  onAgingPeriods: () => void;
}

/** Customer-only D365 balance inquiry. Vendor balance retains the shared inquiry page. */
export function CustomerBalancePage({
  balance,
  relatedBalance,
  relatedUnavailable,
  refreshing,
  onBack,
  onRefresh,
  onOpenTransactions,
  onDetails,
  onAgingPeriods,
}: CustomerBalancePageProps): React.ReactElement {
  const { t, isRtl } = useAppTranslation();
  const tr = (key: string) => t(`partyBalance.${key}`);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [filterVisible, setFilterVisible] = React.useState(false);
  const format = (value: number | null | undefined) =>
    value == null
      ? ''
      : new Intl.NumberFormat(isRtl ? 'ar-SA' : 'en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(value);
  const name = localizedName(balance, isRtl);
  const rows: BalanceRow[] = balance.currencies
    .filter((row) => row.amountCur !== 0 || row.amountMst !== 0 || (row.amountReporting ?? 0) !== 0)
    .map((row) => ({
      id: `currency-${row.currencyCode}`,
      description: tr('balanceInCurrency'),
      currency: row.currencyCode,
      amountCur: row.amountCur,
      amountMst: row.amountMst,
      amountReporting: balance.reportingCurrency ? row.amountReporting : undefined,
    }));
  rows.push(
    {
      id: 'accounting',
      description: tr('accountingBalance'),
      currency: '',
      amountMst: balance.balanceMst,
    },
    {
      id: 'reporting',
      description: tr('reportingBalance'),
      currency: '',
      amountReporting: balance.reportingCurrency ? balance.balanceReporting : undefined,
    },
    { id: 'credit', description: tr('creditLimit'), currency: '', amountMst: balance.creditMax },
    {
      id: 'remaining',
      description: tr('creditRemaining'),
      currency: '',
      amountMst: balance.creditMax - balance.balanceMst,
    }
  );
  const activeRow =
    selectedId && rows.some((row) => row.id === selectedId) ? selectedId : rows[0].id;
  const amountColumn = (
    field: 'amountCur' | 'amountMst' | 'amountReporting',
    headerName: string,
    width: number
  ): ColumnDef<BalanceRow> => ({
    field,
    headerName,
    width,
    align: 'right',
    renderCell: ({ row }) => <Box component="span">{format(row[field])}</Box>,
  });
  const columns: ColumnDef<BalanceRow>[] = [
    {
      field: 'selection',
      headerName: '○',
      width: 36,
      minWidth: 36,
      sortable: false,
      filterable: false,
      renderCell: ({ row }) => (
        <Radio
          checked={row.id === activeRow}
          tabIndex={-1}
          aria-hidden
          size="small"
          sx={{ p: 0, pointerEvents: 'none', '& .MuiSvgIcon-root': { fontSize: 16 } }}
        />
      ),
    },
    { field: 'description', headerName: tr('description'), width: 235 },
    { preview: { entity: 'currency' }, field: 'currency', headerName: tr('currency'), width: 95 },
    amountColumn('amountCur', tr('balanceCurrency'), 125),
    amountColumn('amountMst', tr('balance'), 95),
    amountColumn('amountReporting', tr('balanceReporting'), 120),
  ];

  return (
    <Box sx={{ width: '100%', minWidth: 0, height: '100%', bgcolor: 'background.default' }}>
      <ActionPane>
        <ActionPaneBackButton label={t('actions.back')} onClick={onBack} />
        <ActionPaneGroup>
          <ActionPaneButton label={tr('openTransactions')} onClick={onOpenTransactions} />
          <ActionPaneButton label={tr('details')} onClick={onDetails} />
          <ActionPaneButton label={tr('agingPeriods')} onClick={onAgingPeriods} />
        </ActionPaneGroup>
        <ActionPaneGroup>
          <OptionsMenu
            record={balance}
            tableName="CustTable"
            getRecordId={(row) => row.recId}
            title={tr('customerBalance')}
          />
          <ActionPaneButton
            label={t('common.search', 'Search')}
            icon={<SearchIcon />}
            iconOnly
            onClick={() => setFilterVisible((visible) => !visible)}
          />
          <ActionPaneButton
            label={t('actions.refresh', 'Refresh')}
            icon={<RefreshIcon />}
            iconOnly
            onClick={onRefresh}
            disabled={refreshing}
          />
        </ActionPaneGroup>
      </ActionPane>
      <Box sx={{ px: 2, pt: 0.25 }}>
        <Typography sx={{ fontSize: 11, mb: 0.5 }}>
          {balance.accountNum} : {name} &nbsp;|&nbsp; {t('common.standardView', 'Standard view')}
        </Typography>
        <Typography component="h1" sx={{ fontSize: 20, fontWeight: 600, mb: 1.25 }}>
          {tr('customerBalance')}
        </Typography>
        {!balance.reconciled && (
          <Alert severity="warning" sx={{ mb: 1 }}>
            {tr('notReconciled')}
          </Alert>
        )}
        {relatedUnavailable && (
          <Alert severity="info" sx={{ mb: 1 }}>
            {tr('relatedUnavailable')}
          </Alert>
        )}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 0.75 }}>
          <Summary title={tr('customer')}>
            <Field label={tr('accountNumber')} value={balance.accountNum} width={135} />
            <Field label={tr('name')} value={name} />
            <Field label={tr('currency')} value={balance.currencyCode} width={85} />
          </Summary>
          <Summary title={tr('customerBalance')}>
            <Field label={tr('currency')} value={balance.accountingCurrency} width={85} />
            <Field label={tr('balance')} value={format(balance.balanceMst)} width={85} numeric />
            <Field label={tr('show')} value={tr('all')} />
          </Summary>
          <Summary title={tr('vendorBalance')}>
            <Field label={tr('currency')} value={balance.accountingCurrency} width={85} />
            <Field label={tr('balance')} value={format(relatedBalance)} width={85} numeric />
          </Summary>
        </Box>
        <Tabs value="currencies" sx={{ minHeight: 30, mb: 1.25 }}>
          <Tab
            value="currencies"
            label={tr('currencies')}
            sx={{ minHeight: 30, p: 0, minWidth: 65, textTransform: 'none', fontSize: 11 }}
          />
        </Tabs>
        <Box sx={{ height: { xs: 420, md: 'max(310px, calc(100dvh - 330px))' } }}>
          <DataGrid<BalanceRow>
            rows={rows}
            columns={columns}
            getRowId={(row) => row.id}
            height="100%"
            mobilePresentation="table"
            selectedIds={[activeRow]}
            onSelectionChange={(ids) => setSelectedId(ids.length ? String(ids[0]) : null)}
            rowHeight={27}
            headerHeight={27}
            showColumnBorders={false}
            showCellBorders={false}
            hideColumnMenu
            hideToolbar
            hideFooter
            hideSidebar
            hideFilterRow={!filterVisible}
            selectionMode="single"
            storageKey="customer.open-balance-currency.reference-v4"
          />
        </Box>
      </Box>
    </Box>
  );
}

function Summary({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <Box sx={{ width: 180, minWidth: 180, flex: '0 0 180px' }}>
      <Typography sx={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', mb: 1 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

function Field({
  label,
  value,
  width = 180,
  numeric = false,
}: {
  label: string;
  value: string;
  width?: number;
  numeric?: boolean;
}): React.ReactElement {
  return (
    <Box sx={{ width, maxWidth: '100%', mb: 0.8 }}>
      <Typography sx={{ fontSize: 11, mb: 0.2 }}>{label}</Typography>
      <Box
        component="output"
        aria-label={label}
        title={value}
        sx={{ display: 'block', overflow: 'hidden' }}
      >
        <EditableViewField label={label} value={value} numeric={numeric} />
      </Box>
    </Box>
  );
}
