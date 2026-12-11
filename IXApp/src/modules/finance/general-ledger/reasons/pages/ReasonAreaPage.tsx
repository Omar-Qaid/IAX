import React, { useMemo } from 'react';
import { errorMessageOrNull } from '@core/errors/errorMessage';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SimpleListPage, type EnterpriseListConfig } from '@patterns/simple-list/SimpleListPage';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { reasonTableApi, type ReasonTableRecord } from '../api/reasonTableApi';

/** The ReasonTable area flag a reasons page edits and filters on. */
export type ReasonArea = 'ledger' | 'cust' | 'vend' | 'bank';

const AREA_TEXT: Record<ReasonArea, { title: string; column: string }> = {
  ledger: { title: 'Ledger reasons', column: 'Ledger' },
  cust: { title: 'Customer reasons', column: 'Customer' },
  vend: { title: 'Vendor reasons', column: 'Vendor' },
  bank: { title: 'Bank reasons', column: 'Bank' },
};

/**
 * D365 Ledger reasons / Customer reasons / Vendor reasons: the same ReasonTable grid filtered to
 * the codes allowed for one area. A new code is created for that area; clearing the area flag
 * removes the code from this list but keeps it for the other areas (Financial reasons shows all).
 */
export function ReasonAreaPage({ area }: { area: ReasonArea }): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const queryClient = useQueryClient();
  const key = ['general-ledger', 'financial-reasons', company] as const;
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => reasonTableApi.list(signal) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });
  const text = AREA_TEXT[area];
  const title = t(`reasonAreas.${area}.title`, text.title);
  const rows = useMemo(
    () => (query.data ?? []).filter((row) => row[area]).sort((a, b) => a.reason.localeCompare(b.reason)),
    [query.data, area]
  );

  const columns = useMemo<ColumnDef<ReasonTableRecord>[]>(
    () => [
      {
        field: 'reason',
        headerName: t('financialReasons.reason', 'Reason code'),
        width: 120,
        editable: true,
      },
      {
        field: 'description',
        headerName: t('financialReasons.defaultComment', 'Default comment'),
        width: 260,
        editable: true,
      },
      {
        field: area,
        headerName: t(`reasonAreas.${area}.column`, text.column),
        width: 90,
        type: 'boolean',
        editable: true,
      },
    ],
    [area, t, text.column]
  );

  const config: EnterpriseListConfig<ReasonTableRecord> = {
    titleIsView: true,
    recordTableName: 'ReasonTable',
    getAuditRecordId: (row) => row.recId,
    contextLabel: title,
    searchMode: 'quick',
    crud: {
      onDelete: async (selected) => {
        try {
          await Promise.all(selected.map((row) => reasonTableApi.delete(row)));
        } finally {
          await refresh();
        }
      },
    },
  };

  return (
    <SimpleListPage
      title={title}
      enterpriseConfig={config}
      dataSource={{
        type: 'controlled',
        rows,
        loading: query.isLoading,
        error: errorMessageOrNull(query.error),
        refresh: () => void query.refetch(),
      }}
      columns={columns}
      dataGridProps={{
        showCellBorders: false,
        showColumnBorders: false,
        storageKey: `general-ledger.reasons.${area}`,
        masterForm: true,
        onNewRow: () => ({
          id: `new-${crypto.randomUUID()}`,
          recId: 0,
          reason: '',
          description: '',
          ledger: false,
          cust: false,
          vend: false,
          bank: false,
          [area]: true,
        }),
        onRowSave: async (values, isNew) => {
          const record = values as ReasonTableRecord;
          const reason = String(record.reason ?? '').trim().toUpperCase();
          if (!reason) throw new Error(t('financialReasons.reasonRequired', 'Reason code is required.'));
          if (reason.length > 10) throw new Error(t('financialReasons.reasonTooLong', 'At most 10 characters.'));
          const next = { ...record, reason, [area]: Boolean(record[area]) };
          if (isNew) await reasonTableApi.create(next);
          else await reasonTableApi.update(next);
          await refresh();
        },
      }}
    />
  );
}

export const LedgerReasonsPage = () => <ReasonAreaPage area="ledger" />;
export const CustReasonsPage = () => <ReasonAreaPage area="cust" />;
export const VendReasonsPage = () => <ReasonAreaPage area="vend" />;
