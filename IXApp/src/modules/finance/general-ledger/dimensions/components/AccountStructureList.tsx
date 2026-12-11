import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import { ActionPaneButton } from '@shared/components/action-pane/ActionPaneButton';
import { useScopedRecordSelection } from '@shared/hooks/useScopedRecordSelection';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAuth } from '@core/auth/useAuth';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { accountStructureApi, type AccountStructureRecord } from '../api/accountStructureApi';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../routes/generalLedgerRoutePaths';

/** The account-structure overview opens the existing detail editor instead of embedding it. */
export function AccountStructureList(): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const { hasPermission } = useAuth();
  const navigate = useNavigate();
  const query = useQuery({
    queryKey: ['list-details', `account-structures-${company}`],
    queryFn: ({ signal }) => accountStructureApi.list(signal),
  });
  const rows = query.data ?? [];
  const [selected, setSelected] = useScopedRecordSelection(company, rows, (row) => row.id);
  const path = GENERAL_LEDGER_ROUTE_PATHS.ACCOUNT_STRUCTURES;
  const open = (row: AccountStructureRecord) => `${path}?record=${encodeURIComponent(row.id)}`;
  return (
    <SimpleListPage<AccountStructureRecord>
      title={t('accountStructures.title', 'Account structures')}
      recordTableName="DimensionHierarchy"
      enterpriseConfig={{ readOnly: true, titleIsView: true }}
      actionPane={
        <>
          <ActionPaneButton
            label={t('common.new', 'New')}
            disabled={!hasPermission(PERMISSIONS.DIMENSION_EDIT)}
            onClick={() => navigate(`${path}?mode=new`)}
          />
          <ActionPaneButton
            label={t('actions.viewDetails', 'View details')}
            disabled={!selected}
            onClick={() => selected && navigate(open(selected))}
          />
        </>
      }
      columns={[
        {
          field: 'name',
          headerName: t('accountStructures.name', 'Name'),
          width: 220,
          getDetailHref: open,
        },
        {
          field: 'description',
          headerName: t('accountStructures.description', 'Description'),
          width: 220,
        },
        {
          field: 'isDraft',
          headerName: t('common.status', 'Status'),
          width: 160,
          valueGetter: ({ row }) =>
            row.isDraft
              ? t('accountStructures.status.draft', 'Draft')
              : t('accountStructures.status.active', 'Active'),
        },
        {
          field: 'segments',
          headerName: t('accountStructures.segments', 'Segments'),
          width: 340,
          valueGetter: ({ row }) => row.segments.map((segment) => segment.dimension).join('-'),
        },
      ]}
      dataSource={{
        type: 'controlled',
        rows,
        loading: query.isFetching,
        error: query.error?.message,
        refresh: () => void query.refetch(),
      }}
      dataGridProps={{
        storageKey: 'general-ledger.account-structures',
        showCellBorders: false,
        showColumnBorders: false,
        hideSidebar: true,
        hideFooter: true,
        selectedIds: selected ? [selected.id] : [],
        onSelectionChange: (ids) =>
          setSelected(rows.find((row) => row.id === String(ids[0])) ?? null),
      }}
    />
  );
}
