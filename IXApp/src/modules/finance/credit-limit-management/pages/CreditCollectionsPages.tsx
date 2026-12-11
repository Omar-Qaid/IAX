import React from 'react';
import { errorMessageOrNull } from '@core/errors/errorMessage';
import { Button, MenuItem, TextField } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { SimpleListPage } from '@patterns/simple-list/SimpleListPage';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import {
  creditCollectionsApi,
  type CreditCollectionResource,
  type CreditCollectionRow,
} from '../api/creditCollectionsApi';
import { CREDIT_LIMIT_ROUTE_PATHS } from '../creditLimitRoutePaths';

type PageKind = CreditCollectionResource | 'lines';
const definitions: Record<PageKind, { table: string; columns: [string, string, number][] }> = {
  holds: {
    table: 'CredManTable',
    columns: [
      ['credManId', 'Credit hold ID', 140],
      ['active', 'Active', 80],
      ['reviewDate', 'Review date', 120],
      ['salesId', 'Sales order', 140],
      ['salesTotal', 'Sales total', 120],
      ['documentStatus', 'Document status check', 150],
      ['deliveryDate', 'Ship date', 120],
      ['paymentTerm', 'Terms of payment', 140],
      ['custAccount', 'Customer account', 150],
      ['customerName', 'Customer name', 220],
      ['credManGroupId', 'Credit management group', 180],
      ['credManReason', 'Credit hold reason', 160],
    ],
  },
  adjustments: {
    table: 'CredManCreditLimitAdjTable',
    columns: [
      ['journalId', 'Credit limit adjustment', 180],
      ['adjustmentType', 'Credit limit adjustment type', 210],
      ['description', 'Description', 280],
      ['posted', 'Posted', 90],
      ['status', 'Approval status', 150],
    ],
  },
  lines: {
    table: 'CredManCreditLimitAdjTrans',
    columns: [
      ['custAccount', 'Customer account', 150],
      ['creditLimitId', 'Customer credit group', 170],
      ['customerName', 'Name', 220],
      ['creditMax', 'Credit limit', 130],
      ['creditMaxNew', 'New credit limit', 140],
      ['expiryDate', 'Expiration date', 140],
    ],
  },
  groups: {
    table: 'CredManGroup',
    columns: [
      ['groupId', 'Credit management group', 200],
      ['name', 'Description', 320],
    ],
  },
  reasons: {
    table: 'CredManReasonTable',
    columns: [
      ['type', 'Reason type', 140],
      ['reasonId', 'Reason', 150],
      ['description', 'Description', 320],
    ],
  },
};
const titles: Record<PageKind, string> = {
  holds: 'Credit management hold list',
  adjustments: 'Credit limit adjustments',
  lines: 'Credit limit adjustment lines',
  groups: 'Credit management groups',
  reasons: 'Credit management reasons',
};

function CreditCollectionList({ kind }: { kind: PageKind }): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  const { journalId = '' } = useParams<{ journalId: string }>();
  return (
    <CompanyList
      key={`${company}:${kind}:${journalId}`}
      kind={kind}
      company={company}
      journalId={journalId}
    />
  );
}
function CompanyList({
  kind,
  company,
  journalId,
}: {
  kind: PageKind;
  company: string;
  journalId: string;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const navigate = useNavigate();
  const [posted, setPosted] = React.useState('0');
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const query = useQuery({
    queryKey: ['credit-collections', company, kind, journalId],
    queryFn: ({ signal }) =>
      kind === 'lines'
        ? creditCollectionsApi.lines(journalId, signal)
        : creditCollectionsApi.list(kind, signal),
    enabled: kind !== 'lines' || Boolean(journalId),
  });
  const definition = definitions[kind];
  const columns: ColumnDef<CreditCollectionRow>[] = definition.columns.map(
    ([field, label, width]) => ({
      field,
      headerName: t(`creditCollections.fields.${field}`, label),
      width,
      ...(kind === 'adjustments' && field === 'journalId'
        ? {
            renderCell: ({ row }: { row: CreditCollectionRow }) => (
              <Button
                size="small"
                onClick={(event) => {
                  event.stopPropagation();
                  navigate(
                    `${CREDIT_LIMIT_ROUTE_PATHS.ADJUSTMENTS}/${encodeURIComponent(String(row.journalId))}/lines`
                  );
                }}
              >
                {row.journalId}
              </Button>
            ),
          }
        : ['posted', 'active'].includes(field)
          ? {
              renderCell: ({ row }: { row: CreditCollectionRow }) =>
                Number(row[field]) === 1 ? t('common.yes', 'Yes') : t('common.no', 'No'),
            }
          : /Date$/.test(field)
            ? {
                renderCell: ({ row }: { row: CreditCollectionRow }) =>
                  String(row[field] ?? '').startsWith('0001-')
                    ? ''
                    : String(row[field] ?? '').slice(0, 10),
              }
            : {}),
    })
  );
  const rows = (query.data ?? []).filter(
    (row) => kind !== 'adjustments' || posted === 'all' || String(row.posted) === posted
  );
  return (
    <SimpleListPage
      title={t(`creditCollections.${kind}`, titles[kind])}
      subtitle={kind === 'lines' ? journalId : undefined}
      enterpriseConfig={{
        readOnly: true,
        commands:
          kind === 'adjustments'
            ? [
                {
                  id: 'lines',
                  label: t('creditCollections.openLines', 'Lines'),
                  disabled: !rows.some((row) => row.id === selectedId),
                  onClick: () => {
                    const selected = rows.find((row) => row.id === selectedId);
                    if (selected)
                      navigate(
                        `${CREDIT_LIMIT_ROUTE_PATHS.ADJUSTMENTS}/${encodeURIComponent(String(selected.journalId))}/lines`
                      );
                  },
                },
              ]
            : [],
        searchMode: 'quick',
        recordTableName: definition.table,
        getAuditRecordId: (row) => row.recId,
      }}
      dataSource={{
        type: 'controlled',
        rows,
        loading: query.isLoading,
        error: errorMessageOrNull(query.error),
        refresh: () => {
          void query.refetch();
        },
      }}
      columns={columns}
      filterBar={
        kind === 'adjustments' ? (
          <TextField
            select
            size="small"
            label={t('creditCollections.show', 'Show')}
            value={posted}
            onChange={(e) => setPosted(e.target.value)}
            sx={{ width: 180, m: 1 }}
          >
            <MenuItem value="0">{t('creditCollections.notPosted', 'Not posted')}</MenuItem>
            <MenuItem value="1">{t('creditCollections.posted', 'Posted')}</MenuItem>
            <MenuItem value="all">{t('common.all', 'All')}</MenuItem>
          </TextField>
        ) : undefined
      }
      dataGridProps={{
        storageKey: `credit-collections.${kind}`,
        hideSidebar: false,
        onSelectionChange: (ids) => setSelectedId(ids.length ? String(ids[0]) : null),
      }}
      belowGridContent={t(
        'creditCollections.readOnly',
        'Existing records are shown for reference. Credit hold release and adjustment posting are not available.'
      )}
    />
  );
}
export const CredManTableListPage = () => <CreditCollectionList kind="holds" />;
export const CredManCreditLimitAdjTablePage = () => <CreditCollectionList kind="adjustments" />;
export const CredManCreditLimitAdjTransPage = () => <CreditCollectionList kind="lines" />;
export const CredManGroupPage = () => <CreditCollectionList kind="groups" />;
export const CredManReasonTablePage = () => <CreditCollectionList kind="reasons" />;
