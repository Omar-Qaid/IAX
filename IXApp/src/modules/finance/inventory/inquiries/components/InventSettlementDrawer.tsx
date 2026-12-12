import React, { useMemo, useState } from 'react';
import { Button, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AppActionDrawer } from '@shared/components/dialogs/AppActionDrawer';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { errorMessageOrNull } from '@core/errors/errorMessage';
import { GENERAL_LEDGER_ROUTE_PATHS } from '@modules/finance/general-ledger/routes/generalLedgerRoutePaths';
import { PRODUCT_INFORMATION_ROUTE_PATHS } from '@modules/finance/product-information/routes/productInformationRoutePaths';
import {
  inventSettlementApi,
  type InventSettlementRecord,
  type InventSettlementScope,
} from '../api/inventSettlementApi';

type SettlementRow = InventSettlementRecord & { id: string };

/**
 * D365 Settlements (InventSettlement), read-only: opened from an inventory transaction (settlements
 * in the transaction) or from a closing run (settlements of its voucher). Voucher opens the general
 * ledger voucher the settlement adjustment posted.
 */
export function InventSettlementDrawer({
  scope,
  caption,
  onClose,
}: {
  scope: InventSettlementScope | null;
  /** The D365 caption context, e.g. `ITEM : LOT-000001` or the closing voucher. */
  caption: string;
  onClose: () => void;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState<string>();
  const label = (key: string, fallback: string) => t(`inventSettlement.fields.${key}`, fallback);
  const settlements = useQuery({
    queryKey: ['inventory', 'settlements', scope],
    queryFn: ({ signal }) => inventSettlementApi.inquiry(scope!, signal),
    enabled: scope !== null,
  });
  const rows = useMemo<SettlementRow[]>(
    () => (settlements.data ?? []).map((x) => ({ ...x, id: String(x.recId) })),
    [settlements.data]
  );
  const selected = rows.find((row) => row.id === selectedId) ?? rows[0];
  const columns = useMemo<ColumnDef<SettlementRow>[]>(
    () => [
      {
        field: 'itemId',
        headerName: label('itemNumber', 'Item number'),
        width: 130,
        preview: { entity: 'releasedProduct' },
        getDetailHref: (row) => PRODUCT_INFORMATION_ROUTE_PATHS.releasedProductDetails(row.itemId),
      },
      { field: 'reference', headerName: label('reference', 'Reference'), width: 120 },
      { field: 'referenceNumber', headerName: label('number', 'Number'), width: 130 },
      { field: 'transDate', headerName: label('date', 'Date'), width: 105, type: 'date' },
      { field: 'voucher', headerName: label('voucher', 'Voucher'), width: 140 },
      {
        field: 'qtySettled',
        headerName: label('qtySettled', 'Settled quantity'),
        width: 110,
        type: 'number',
        align: 'right',
      },
      {
        field: 'costAmountSettled',
        headerName: label('costAmountSettled', 'Amount settled'),
        width: 120,
        type: 'number',
        align: 'right',
      },
      {
        field: 'costAmountAdjustment',
        headerName: label('costAmountAdjustment', 'Adjustment'),
        width: 110,
        type: 'number',
        align: 'right',
      },
      { field: 'settleType', headerName: label('settleType', 'Settlement type'), width: 120 },
      { field: 'settleModel', headerName: label('settleModel', 'Inventory model'), width: 130 },
      {
        field: 'cancelled',
        headerName: label('cancelled', 'Canceled'),
        width: 85,
        type: 'boolean',
      },
    ],
    // label only reads t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t]
  );
  const error = errorMessageOrNull(settlements.error);

  return (
    <AppActionDrawer
      open={scope !== null}
      onClose={onClose}
      width={1100}
      title={`${t('inventSettlement.title', 'Settlements')} | ${caption}`}
      viewLabel={t('common.standardView', 'Standard view')}
      actions={
        <>
          <Button
            disabled={!selected?.voucher}
            onClick={() =>
              selected &&
              navigate(
                `${GENERAL_LEDGER_ROUTE_PATHS.VOUCHER_TRANSACTIONS}?${new URLSearchParams({
                  voucher: selected.voucher,
                })}`
              )
            }
          >
            {t('inventSettlement.commands.voucher', 'Voucher')}
          </Button>
          <Button variant="contained" onClick={onClose}>
            {t('actions.close', 'Close')}
          </Button>
        </>
      }
    >
      {error ? (
        <Typography color="error">{error}</Typography>
      ) : (
        <DataGrid
          rows={rows}
          columns={columns}
          loading={settlements.isLoading}
          height={420}
          hideToolbar
          hideSidebar
          hideFooter
          selectionMode="single"
          onSelectionChange={(selection) => setSelectedId(selection[0]?.toString())}
          onRowClick={(row) => setSelectedId(row.id)}
          storageKey="inventory.settlements"
        />
      )}
    </AppActionDrawer>
  );
}
