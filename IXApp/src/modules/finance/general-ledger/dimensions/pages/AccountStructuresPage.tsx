import React, { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Box, Checkbox, FormControlLabel, Stack, TextField, Typography } from '@mui/material';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { DualListSelector } from '@shared/components/fields/DualListSelector';
import { DataGrid } from '@shared/components/data-grid/DataGrid';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useNotifications } from '@shared/hooks/useNotifications';
import { useAuth } from '@core/auth/useAuth';
import { accountStructureApi, type AccountStructureRecord } from '../api/accountStructureApi';
import { financialDimensionApi, MAIN_ACCOUNT_DIMENSION } from '../api/financialDimensionApi';
import { AccountStructureList } from '../components/AccountStructureList';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../routes/generalLedgerRoutePaths';
import { errorMessage } from '@core/errors/errorMessage';

/**
 * D365 General ledger > Chart of accounts > Structures > Configure account structures.
 * A structure is created as a draft: its segments (main account first) and the allowed values of
 * each segment, written as D365 writes them (`;` separated, `..` range, `*` any, `""` blank).
 * A draft constrains nothing until it is activated; an active structure is read only and is
 * assigned to the ledger from the Ledger page.
 */
export function AccountStructuresPage(): React.ReactElement {
  const [params] = useSearchParams();
  const recordId = params.get('record') ?? undefined;
  const create = params.get('mode') === 'new';
  return recordId || create ? (
    <AccountStructureDetails recordId={recordId} create={create} />
  ) : (
    <AccountStructureList />
  );
}

export function AccountStructureDetails({
  recordId,
  create = false,
}: {
  recordId?: string;
  create?: boolean;
}): React.ReactElement {
  const navigate = useNavigate();
  const { notifyError } = useNotifications();
  const { hasPermission } = useAuth();
  const canActivate = hasPermission(PERMISSIONS.DIMENSION_EDIT);
  const [activating, setActivating] = React.useState(false);
  const activationPending = React.useRef(false);
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const queryClient = useQueryClient();
  const key = `account-structures-${company}`;
  const dimensions = useQuery({
    queryKey: ['general-ledger', 'financial-dimensions', company],
    queryFn: ({ signal }) => financialDimensionApi.list(signal),
  });
  const items = useMemo(
    () => [MAIN_ACCOUNT_DIMENSION, ...(dimensions.data ?? []).map((x) => x.name)],
    [dimensions.data]
  );
  const status = (x: AccountStructureRecord) =>
    x.isDraft
      ? t('accountStructures.status.draft', 'Draft')
      : t('accountStructures.status.active', 'Active');
  const segmentsText = (x: AccountStructureRecord) => x.segments.map((s) => s.dimension).join('-');

  const runAndRefresh = async (action: () => Promise<unknown>) => {
    if (activationPending.current) return;
    activationPending.current = true;
    setActivating(true);
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: ['list-details', key] });
    } catch (error) {
      notifyError(errorMessage(error));
    } finally {
      activationPending.current = false;
      setActivating(false);
    }
  };

  const config = useMemo<EnterpriseListDetailsConfig<AccountStructureRecord>>(
    () => ({
      recordTableName: 'DimensionHierarchy',
      initialSelectedId: recordId,
      initialMode: create ? 'new' : 'view',
      backCommand: { onClick: () => navigate(GENERAL_LEDGER_ROUTE_PATHS.ACCOUNT_STRUCTURES) },
      onCancel: create ? () => navigate(GENERAL_LEDGER_ROUTE_PATHS.ACCOUNT_STRUCTURES) : undefined,
      interactionLocked: activating,
      canEditRecord: () => false,
      getAuditRecordId: (x) => x.recId,
      filterStorageKey: 'account-structures',
      dataSource: {
        type: 'remote',
        key,
        load: accountStructureApi.list,
        create: (x) =>
          accountStructureApi.create({
            name: x.name.trim(),
            description: x.description.trim(),
            segments: x.segments.map((s) => ({
              dimension: s.dimension,
              allowedValues: s.allowedValues.trim() || '*',
            })),
          }),
        update: () =>
          Promise.reject(
            new Error(
              t(
                'accountStructures.readOnly',
                'A saved account structure cannot be changed. Create a new structure instead.'
              )
            )
          ),
      },
      createRecord: () => ({
        id: `new-${crypto.randomUUID()}`,
        recId: 0,
        name: '',
        description: '',
        isDraft: true,
        isAssignedToLedger: false,
        segments: [
          { level: 1, dimension: MAIN_ACCOUNT_DIMENSION, allowedValues: '*', allowsBlank: false },
        ],
      }),
      getPrimaryText: (x) => x.name,
      getSecondaryText: (x) => `${x.description} · ${status(x)}`,
      matchesSearch: (x, q) =>
        `${x.name} ${x.description} ${segmentsText(x)}`
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
      getValues: () => ({}),
      setValues: (x) => x,
      status: (x) => status(x),
      headerFields: [
        {
          id: 'name',
          width: 180,
          label: t('accountStructures.name', 'Name'),
          disabledWhen: (x) => x.recId > 0,
          getValue: (x) => x.name,
          setValue: (x, v) => ({ ...x, name: String(v ?? '') }),
        },
        {
          id: 'description',
          width: 220,
          label: t('accountStructures.description', 'Description'),
          disabledWhen: (x) => x.recId > 0,
          getValue: (x) => x.description,
          setValue: (x, v) => ({ ...x, description: String(v ?? '') }),
        },
        {
          id: 'segments',
          width: 320,
          label: t('accountStructures.segments', 'Segments'),
          type: 'display',
          disabled: true,
          getValue: (x) => segmentsText(x),
          setValue: (x) => x,
        },
      ],
      sections: ({ record, editing, onRecordChange }) => {
        const isNew = record.recId === 0;
        const setSegments = (names: string[]) =>
          onRecordChange({
            ...record,
            segments: names.map((dimension, index) => ({
              level: index + 1,
              dimension,
              allowedValues:
                record.segments.find((s) => s.dimension === dimension)?.allowedValues ?? '*',
              allowsBlank: false,
            })),
          });
        return [
          ...(isNew
            ? [
                {
                  id: 'segment-choice',
                  title: t('accountStructures.addSegments', 'Add segments'),
                  defaultExpanded: true,
                  content: (
                    <DualListSelector
                      items={items}
                      value={record.segments.map((s) => s.dimension)}
                      locked={[MAIN_ACCOUNT_DIMENSION]}
                      disabled={!editing}
                      onChange={setSegments}
                      availableLabel={t(
                        'accountStructures.availableSegments',
                        'Available segments'
                      )}
                      selectedLabel={t('accountStructures.selectedSegments', 'Selected segments')}
                    />
                  ),
                },
              ]
            : []),
          {
            id: 'segments',
            title: t('accountStructures.segmentsAndValues', 'Segments and allowed values'),
            defaultExpanded: true,
            content: (
              <Stack spacing={1.5} sx={{ maxWidth: isNew ? 720 : undefined }}>
                {!isNew && (
                  // D365 shows the structure as one grid row: a column per segment, its allowed values in the cell.
                  <DataGrid
                    rows={[
                      {
                        id: record.id,
                        ...Object.fromEntries(
                          record.segments.map((segment) => [
                            segment.dimension,
                            segment.allowsBlank
                              ? `${segment.allowedValues};""`
                              : segment.allowedValues,
                          ])
                        ),
                      },
                    ]}
                    columns={record.segments.map((segment) => ({
                      field: segment.dimension,
                      headerName: segment.dimension,
                      width: 200,
                    }))}
                    height={200}
                    hideToolbar
                    hideSidebar
                    hideFooter
                    storageKey={`general-ledger.account-structure-${record.segments.length}`}
                  />
                )}
                {isNew &&
                  record.segments.map((segment, index) => (
                    <Box
                      key={segment.dimension}
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: '200px 1fr',
                        gap: 2,
                        alignItems: 'center',
                      }}
                    >
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {segment.dimension}
                      </Typography>
                      <TextField
                        size="small"
                        value={segment.allowedValues}
                        disabled={!editing || !isNew}
                        placeholder="*"
                        slotProps={{ htmlInput: { 'aria-label': segment.dimension } }}
                        onChange={(event) =>
                          onRecordChange({
                            ...record,
                            segments: record.segments.map((s, i) =>
                              i === index ? { ...s, allowedValues: event.target.value } : s
                            ),
                          })
                        }
                      />
                    </Box>
                  ))}
                <Typography variant="caption" color="text.secondary">
                  {t(
                    'accountStructures.allowedValuesHelp',
                    'Separate values with ";". Use ".." for a range (110000..119999), "*" for any value and "" to allow a blank value.'
                  )}
                </Typography>
                {!isNew && (
                  <FormControlLabel
                    disabled
                    control={<Checkbox size="small" checked={record.isAssignedToLedger} />}
                    label={t('accountStructures.assigned', 'Assigned to the ledger')}
                  />
                )}
              </Stack>
            ),
          },
        ];
      },
      commands: (record) => [
        {
          id: 'activate',
          label: t('accountStructures.commands.activate', 'Activate'),
          requiresSelection: true,
          disabled: !canActivate || activating || !record?.recId || !record.isDraft,
          onClick: (selected) =>
            selected && void runAndRefresh(() => accountStructureApi.activate(selected.name)),
        },
      ],
      permissions: {
        view: PERMISSIONS.DIMENSION_VIEW,
        create: PERMISSIONS.DIMENSION_EDIT,
        edit: PERMISSIONS.DIMENSION_EDIT,
      },
      validate: (x) => {
        const errors: Record<string, string> = {};
        if (!x.name.trim())
          errors.name = t('accountStructures.validation.nameRequired', 'Name is required.');
        if (x.segments[0]?.dimension !== MAIN_ACCOUNT_DIMENSION)
          errors.segments = t(
            'accountStructures.validation.mainAccountFirst',
            'The main account must be the first segment.'
          );
        return errors;
      },
      presentation: {
        mode: 'list',
        listInitiallyVisible: false,
        listWidth: 280,
        listResizable: true,
      },
    }),
    // runAndRefresh and the text helpers only read t, key and queryClient.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, key, t, activating, canActivate, recordId, create, navigate]
  );

  return (
    <ListDetailsPage
      variant="enterprise"
      title={t('accountStructures.title', 'Account structures')}
      config={config}
    />
  );
}
