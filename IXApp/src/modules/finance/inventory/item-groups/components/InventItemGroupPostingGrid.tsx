import React from 'react';
import { MenuItem, TextField } from '@mui/material';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import { LedgerAccountSegmentsPreview } from '@shared/components/record-preview';
import type { ColumnDef } from '@shared/components/data-grid/types';
import type { InventItemGroupPosting, InventItemGroupRecord } from '../api/inventItemGroupApi';

export interface PostingRowDefinition {
  accountType: number;
  label: string;
  /** Outside the basic AP / AR / GL / Inventory scope: shown, but not editable. */
  readOnly?: boolean;
}

interface PostingRow extends InventItemGroupPosting {
  accountLabel: string;
  readOnly: boolean;
}

export function InventItemGroupPostingGrid({
  record,
  editing,
  rows: definitions,
  ledgerAccounts,
  storageKey,
  onRecordChange,
}: {
  record: InventItemGroupRecord;
  editing: boolean;
  rows: PostingRowDefinition[];
  ledgerAccounts: InventItemGroupPosting[];
  storageKey: string;
  onRecordChange: (record: InventItemGroupRecord) => void;
}): React.ReactElement {
  const rows: PostingRow[] = definitions.map((definition) => {
    const posting = record.postings.find((item) => item.accountType === definition.accountType);
    return {
      id: posting?.id ?? `account-type-${definition.accountType}`,
      accountType: definition.accountType,
      accountLabel: definition.label,
      readOnly: definition.readOnly === true,
      ledgerDimension: posting?.ledgerDimension ?? '0',
      mainAccount: posting?.mainAccount ?? '',
    };
  });
  const setAccount = (accountType: number, ledgerDimension: string) => {
    const account = ledgerAccounts.find((item) => item.ledgerDimension === ledgerDimension);
    const next: InventItemGroupPosting = {
      id:
        record.postings.find((item) => item.accountType === accountType)?.id ??
        `new-${crypto.randomUUID()}`,
      accountType,
      ledgerDimension,
      mainAccount: account?.mainAccount ?? '',
    };
    onRecordChange({
      ...record,
      postings: record.postings.some((item) => item.accountType === accountType)
        ? record.postings.map((item) => (item.accountType === accountType ? next : item))
        : [...record.postings, next],
    });
  };
  const columns: ColumnDef<PostingRow>[] = [
    { field: 'accountLabel', headerName: 'inventPosting.fields.accountType', width: 220 },
    {
      field: 'mainAccount',
      headerName: 'inventPosting.fields.mainAccount',
      minWidth: 220,
      flex: 1,
      renderCell: ({ row }) => (
        <LedgerAccountSegmentsPreview
          segments={[{ segment: 'MainAccount', value: row.mainAccount }]}
        >
          {editing && !row.readOnly ? (
            <TextField
              select
              variant="standard"
              value={row.ledgerDimension}
              onChange={(event) => setAccount(row.accountType, event.target.value || '0')}
              fullWidth
              slotProps={{ select: { displayEmpty: true } }}
            >
              <MenuItem value="0">&nbsp;</MenuItem>
              {ledgerAccounts.map((account) => (
                <MenuItem key={account.ledgerDimension} value={account.ledgerDimension}>
                  {account.mainAccount}
                </MenuItem>
              ))}
            </TextField>
          ) : (
            row.mainAccount
          )}
        </LedgerAccountSegmentsPreview>
      ),
    },
  ];
  return (
    <DataGrid
      rows={rows}
      columns={columns}
      // D365 shows about six rows per section and scrolls the rest.
      height={30 + Math.min(rows.length, 6) * 28 + 2}
      rowHeight={28}
      selectionMode="single"
      hideToolbar
      hideFooter
      hideSidebar
      hideFilterRow
      storageKey={storageKey}
    />
  );
}
