import React from 'react';
import { Autocomplete, TextField } from '@mui/material';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { LedgerAccountSegmentsPreview } from '@shared/components/record-preview';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import type { MainAccountRecord } from '../../main-account/api/mainAccountApi';
import type { GainLossAccountType, LedgerGainLossAccountRecord } from '../api/ledgerApi';

const GAIN_LOSS_LABELS: Record<GainLossAccountType, string> = {
  1: 'Realized gain',
  2: 'Realized loss',
  3: 'Unrealized gain',
  4: 'Unrealized loss',
};

export interface GainLossAccountsGridProps {
  rows: LedgerGainLossAccountRecord[];
  editing: boolean;
  mainAccounts: MainAccountRecord[];
  onChange: (rows: LedgerGainLossAccountRecord[]) => void;
  storageKey: string;
}

/**
 * D365 "Accounts for currency revaluation" grid: one main account per posting type. Shared by the
 * Ledger form (LedgerGainLossAccount) and Currency revaluation accounts (CurrencyLedgerGainLossAccount).
 */
export function GainLossAccountsGrid({
  rows,
  editing,
  mainAccounts,
  onChange,
  storageKey,
}: GainLossAccountsGridProps): React.ReactElement {
  const { t } = useAppTranslation();
  const accountName = (id: string) => mainAccounts.find((x) => x.mainAccountId === id)?.name ?? '';
  const label = (type: GainLossAccountType) => t(`ledger.gainLoss.${type}`, GAIN_LOSS_LABELS[type]);
  return (
    <DataGrid
      rows={rows.map((x) => ({ ...x, id: String(x.accountType) }))}
      columns={[
        {
          field: 'accountType',
          headerName: t('ledger.posting', 'Posting'),
          width: 180,
          valueGetter: ({ row }) => label(row.accountType),
        },
        {
          field: 'mainAccountId',
          headerName: t('ledger.mainAccount', 'Main account'),
          width: 220,
          renderCell: ({ row }) => (
            <LedgerAccountSegmentsPreview
              segments={[
                {
                  segment: 'MainAccount',
                  value: row.mainAccountId,
                  name: accountName(row.mainAccountId) || row.name,
                },
              ]}
            >
              {editing ? (
                <Autocomplete
                  size="small"
                  fullWidth
                  options={mainAccounts.map((a) => a.mainAccountId)}
                  value={row.mainAccountId || null}
                  getOptionLabel={(id) => `${id} ${accountName(id)}`.trim()}
                  onChange={(_, id) =>
                    onChange(
                      rows.map((g) =>
                        g.accountType === row.accountType
                          ? { ...g, mainAccountId: id ?? '', name: accountName(id ?? '') }
                          : g
                      )
                    )
                  }
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      variant="standard"
                      aria-label={GAIN_LOSS_LABELS[row.accountType]}
                    />
                  )}
                />
              ) : (
                row.mainAccountId
              )}
            </LedgerAccountSegmentsPreview>
          ),
        },
        {
          field: 'name',
          headerName: t('ledger.name', 'Name'),
          width: 320,
          valueGetter: ({ row }) => row.name || accountName(row.mainAccountId),
        },
      ]}
      height={220}
      hideToolbar
      hideSidebar
      hideFooter
      storageKey={storageKey}
    />
  );
}
