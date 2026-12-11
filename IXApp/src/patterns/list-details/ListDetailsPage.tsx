import React from 'react';
import { usePageBreadcrumb } from '@shared/hooks/usePageBreadcrumb';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Grid,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  LinearProgress,
  MenuItem,
  Paper,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import SearchIcon from '@mui/icons-material/Search';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { documentBodySx, documentTypographySx } from '@shared/components/page/documentLayoutStyles';
import { DocumentHeader } from '@shared/components/page/DocumentHeader';
import { PageContainer } from '@shared/components/page/PageContainer';
import { PageHeader } from '@shared/components/page/PageHeader';
import { ActionPane } from '@shared/components/action-pane/ActionPane';
import { ActionPaneButton } from '@shared/components/action-pane/ActionPaneButton';
import { ActionPaneRibbonTrigger } from '@shared/components/action-pane/ActionPaneRibbonTrigger';
import { ActionPaneGroup } from '@shared/components/action-pane/ActionPaneGroup';
import { ActionPaneMenu } from '@shared/components/action-pane/ActionPaneMenu';
import { OptionsMenu } from '@shared/components/action-pane/OptionsMenu';
import { EnterpriseCrudActions } from '@shared/components/action-pane/EnterpriseCrudActions';
import { EnterpriseCommandUtilities } from '@shared/components/action-pane/EnterpriseCommandUtilities';
import { ActionPaneBackButton } from '@shared/components/action-pane/ActionPaneBackButton';
import { RightUtilityRail } from '@shared/components/page/RightUtilityRail';
import { RelatedInformationPanel } from '@shared/components/page/RelatedInformationPanel';
import { EnterpriseFilterPanel } from '@shared/components/data-grid/EnterpriseFilterPanel';
import { PatternDataGrid as DataGrid } from '@shared/components/data-grid/PatternDataGrid';
import { PATTERN_GRID_DEFAULTS } from '@shared/components/data-grid/patternGridDefaults';
import { PageEditSessionContext } from '@shared/components/data-grid/PageEditSession';
import { ENTERPRISE_LIST_DETAILS_DEFAULTS } from './defaults';
import type { DataGridProps } from '@shared/components/data-grid/types';
import { LoadingState } from '@shared/components/feedback/LoadingState';
import { EmptyState } from '@shared/components/feedback/EmptyState';
import { EmptyDataWatermark } from '@shared/components/feedback/EmptyDataWatermark';
import { ErrorState } from '@shared/components/feedback/ErrorState';
import { AccessDeniedState } from '@shared/components/feedback/AccessDeniedState';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { usePermission } from '@core/permissions/usePermission';
import { ListDetailsLayout } from './ListDetailsLayout';
import { useListDetailsPage } from './useListDetailsPage';
import { ConfirmationDialog } from '@shared/components/dialogs/ConfirmationDialog';
import { RecordAttachmentsButton, recordTableId } from '@shared/components/documents';
import type {
  DetailSectionConfig,
  DetailValue,
  EnterpriseListDetailsConfig,
  ListDetailRecord,
  ListDetailsCommand,
  ListDetailsHeaderField,
} from './types';
import { d365 } from '@shared/constants/enterpriseUiTokens';
import { enterpriseSurfaces } from '@shared/constants/enterpriseSurfaces';
import { EditableViewField } from '@shared/components/fields/EditableViewField';
import { LookupNavigationLabel } from '@shared/components/lookups/LookupNavigationLabel';

interface LegacyListDetailsProps<T extends ListDetailRecord> {
  variant?: 'standard';
  title: string;
  subtitle?: string;
  actionPane?: React.ReactNode;
  dataGridProps: DataGridProps<T>;
  detailsPane?: React.ReactNode;
  loading?: boolean;
  selectedId?: string | null;
  dialogs?: React.ReactNode;
}
interface EnterpriseListDetailsProps<T extends ListDetailRecord> {
  variant: 'enterprise';
  title: string;
  config: EnterpriseListDetailsConfig<T>;
  dialogs?: React.ReactNode;
}
export type ListDetailsPageProps<T extends ListDetailRecord = ListDetailRecord> =
  LegacyListDetailsProps<T> | EnterpriseListDetailsProps<T>;

export function ListDetailsPage<T extends ListDetailRecord = ListDetailRecord>(
  props: ListDetailsPageProps<T>
): React.ReactElement {
  return props.variant === 'enterprise' ? (
    <EnterpriseListDetailsPage title={props.title} config={props.config} dialogs={props.dialogs} />
  ) : (
    <LegacyListDetailsPage {...props} />
  );
}

function EnterpriseListDetailsPage<T extends ListDetailRecord>({
  title,
  config,
  dialogs,
}: Omit<EnterpriseListDetailsProps<T>, 'variant'>): React.ReactElement {
  const { t } = useAppTranslation();
  const navigate = useNavigate();
  usePageBreadcrumb(config.breadcrumb, config.subtitle ?? title);
  const listVisibilityStorageKey =
    config.presentation?.listVisibilityStorageKey ??
    (config.recordTableName
      ? 'ixapp.list-details.' + config.recordTableName + '.list-visible'
      : undefined);
  const [listPaneVisible, setListPaneVisible] = React.useState(() => {
    const initial =
      config.presentation?.listInitiallyVisible ??
      ENTERPRISE_LIST_DETAILS_DEFAULTS.listInitiallyVisible;
    if (!listVisibilityStorageKey) return initial;
    try {
      const saved = globalThis.localStorage?.getItem(listVisibilityStorageKey);
      return saved === 'true' ? true : saved === 'false' ? false : initial;
    } catch {
      return initial;
    }
  });
  React.useEffect(() => {
    if (!listVisibilityStorageKey) return;
    try {
      globalThis.localStorage?.setItem(listVisibilityStorageKey, String(listPaneVisible));
    } catch {
      // Browsers can disable local storage.
    }
  }, [listPaneVisible, listVisibilityStorageKey]);
  const [deleteConfirmationOpen, setDeleteConfirmationOpen] = React.useState(false);
  const state = useListDetailsPage(config);
  const selectionChangeRef = React.useRef(config.onSelectionChange);
  React.useLayoutEffect(() => {
    selectionChangeRef.current = config.onSelectionChange;
  });
  React.useEffect(() => {
    selectionChangeRef.current?.(state.selected);
  }, [state.selected]);
  const [emptyPreviewRecord] = React.useState<T>(() => config.createRecord());
  const { hasPermission: canView } = usePermission(config.permissions?.view);
  const { hasPermission: canCreate } = usePermission(config.permissions?.create);
  const { hasPermission: canEdit } = usePermission(config.permissions?.edit);
  const { hasPermission: canDelete } = usePermission(config.permissions?.delete);
  const record = state.draft;
  // Attachment identity follows the record's table, like audit, so a title that
  // names the selected context (a chart of accounts, say) keeps the same documents.
  const attachmentTableId =
    config.attachments?.refTableId ?? recordTableId(config.recordTableName ?? title);
  const selectedAttachmentRecId = state.selected
    ? (config.attachments?.getRefRecId?.(state.selected) ?? Number(state.selected.id))
    : null;
  const attachmentRecId =
    selectedAttachmentRecId != null &&
    Number.isSafeInteger(selectedAttachmentRecId) &&
    selectedAttachmentRecId > 0
      ? selectedAttachmentRecId
      : null;
  const displayedRecord = record ?? emptyPreviewRecord;
  const displayedEditing = Boolean(record) && state.editing;
  const requestFieldEdit =
    state.selected &&
    !displayedEditing &&
    !state.saving &&
    !config.interactionLocked &&
    (!config.canEditRecord || config.canEditRecord(state.selected)) &&
    (config.onFieldEdit || (!config.readOnly && canEdit))
      ? (name: string) => (config.onFieldEdit ? config.onFieldEdit(name) : state.startEdit())
      : undefined;
  const labels = {
    filter: config.filterLabel ?? t('actions.filter'),
    information: config.informationLabel ?? t('common.information'),
    yes: config.yesLabel ?? t('common.yes', 'Yes'),
    no: config.noLabel ?? t('common.no', 'No'),
  };
  const crud = {
    editLabel: t('actions.edit'),
    newLabel: t('actions.new'),
    deleteLabel: t('actions.delete'),
    saveLabel: t('actions.save'),
    cancelLabel: t('actions.cancel'),
    ...config.crud,
  };
  const utilities = {
    personalizeLabel: t('utilities.personalize'),
    guideLabel: t('utilities.guide'),
    notificationsLabel: t('common.notifications'),
    refreshLabel: t('actions.refresh'),
    openWindowLabel: t('utilities.openWindow'),
    notificationCount: 0,
    ...config.utilities,
  };
  const sections =
    typeof config.sections === 'function'
      ? config.sections({
          record: displayedRecord,
          editing: displayedEditing,
          onRecordChange: record ? state.changeRecord : () => undefined,
        })
      : config.sections;
  const resolvedCommands =
    typeof config.commands === 'function'
      ? config.commands(state.selected)
      : (config.commands ?? []);
  /**
   * The action pane keeps the page's own command order, with each dropdown taking
   * the place of its first entry, so a menu sits where the form puts it.
   */
  type ActionPaneEntry =
    { kind: 'menu'; menuLabel: string } | { kind: 'command'; command: ListDetailsCommand<T> };
  const commandEntries = resolvedCommands.flatMap<ActionPaneEntry>((command) =>
    command.menuLabel
      ? resolvedCommands.find((candidate) => candidate.menuLabel === command.menuLabel) === command
        ? [{ kind: 'menu' as const, menuLabel: command.menuLabel }]
        : []
      : [{ kind: 'command' as const, command }]
  );
  if (!canView) return <AccessDeniedState />;
  /**
   * Returns the move to the adjacent record, or undefined at either end, so the
   * pager can both disable its button and perform the step from one call.
   */
  const stepRecord = (offset: -1 | 1): (() => void) | undefined => {
    const rows = state.visibleRecords;
    const index = rows.findIndex((row) => row.id === state.selectedId);
    const target = index < 0 ? undefined : rows[index + offset];
    if (!target || state.editing) return undefined;
    return () => state.choose(target);
  };

  const listPane = config.renderListPane ? (
    config.renderListPane({
      records: state.records,
      visibleRecords: state.visibleRecords,
      selectedId: state.selectedId,
      editing: state.editing && (state.isNew ? canCreate : canEdit),
      loading: state.loading,
      query: state.query,
      filterVisible: state.filterVisible,
      filterLabel: labels.filter,
      onQueryChange: state.setQuery,
      onSelect: state.choose,
    })
  ) : config.presentation?.mode === 'grid' && config.presentation.columns ? (
    <Box sx={{ height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      {state.filterVisible && (
        <Box sx={{ p: 1 }}>
          <TextField
            fullWidth
            size="small"
            placeholder={labels.filter}
            value={state.query}
            disabled={state.editing}
            onChange={(event) => state.setQuery(event.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ fontSize: 16 }} />
                  </InputAdornment>
                ),
              },
            }}
            sx={filterSx}
          />
        </Box>
      )}
      {config.presentation.headerContent}
      <Box sx={{ flex: 1, minHeight: 0 }}>
        <DataGrid
          rows={state.visibleRecords}
          columns={config.presentation.columns}
          loading={state.loading}
          height="100%"
          rowHeight={config.presentation.masterRowHeight ?? PATTERN_GRID_DEFAULTS.rowHeight}
          headerHeight={
            config.presentation.masterHeaderHeight ?? PATTERN_GRID_DEFAULTS.headerHeight
          }
          hideToolbar
          hideFooter
          hideSidebar
          hideFilterRow
          selectionMode="single"
          selectedIds={state.selectedId ? [state.selectedId] : []}
          onRowClick={state.choose}
          storageKey={config.presentation.storageKey}
        />
      </Box>
    </Box>
  ) : (
    <RecordList
      records={state.visibleRecords}
      selectedId={state.selectedId}
      editing={state.editing}
      query={state.query}
      filterVisible={state.filterVisible}
      filterLabel={labels.filter}
      getPrimaryText={config.getPrimaryText}
      getSecondaryText={config.getSecondaryText}
      getProgress={config.getProgress}
      progressLabel={config.progressLabel}
      batchSize={config.presentation?.recordListBatchSize}
      headerContent={config.presentation?.headerContent}
      rowHeight={config.presentation?.masterRowHeight}
      onQueryChange={state.setQuery}
      onSelect={state.choose}
      showEmpty={!state.loading && !state.error}
    />
  );
  const fullscreen = config.presentation?.fullscreenCanvas;
  return (
    <PageEditSessionContext.Provider
      value={
        config.readOnly
          ? null
          : {
              editing: state.editing && (state.isNew ? canCreate : canEdit),
              saving: state.saving || Boolean(config.interactionLocked),
              requestEdit: canEdit && !config.interactionLocked ? state.startEdit : undefined,
              registerEditor: state.registerEditor,
            }
      }
    >
      <PageContainer
        sx={{
          gap: 0,
          minHeight: { xs: 520, lg: 0 },
          height: fullscreen ? 'calc(100dvh - 5px)' : { xs: '100%', lg: '100%' },
          maxHeight: fullscreen ? 'calc(100dvh - 5px)' : { lg: '100%' },
          overflow: 'hidden',
          position: fullscreen ? 'fixed' : 'relative',
          inset: fullscreen ? '5px 0 0 5px' : undefined,
          zIndex: fullscreen ? 1300 : undefined,
          paddingInlineEnd: { lg: `${d365.utilityRailWidth}px` },
          bgcolor: (theme) => enterpriseSurfaces(theme).canvas,
          color: 'text.primary',
          ...documentTypographySx,
        }}
      >
        <ActionPane
          variant="flat"
          expandedContent={config.actionPaneExpandedContent}
          onClickAway={config.onActionPaneClickAway}
          endActions={
            <>
              {config.actionPaneEndContent}
              <EnterpriseCommandUtilities
                disabled={state.editing}
                {...utilities}
                attachmentAction={
                  config.showAttachmentAction === false ? (
                    false
                  ) : (
                    <RecordAttachmentsButton
                      refTableId={attachmentTableId}
                      refRecId={attachmentRecId}
                      disabled={state.editing}
                    />
                  )
                }
                onRefresh={state.refresh}
              />
            </>
          }
        >
          <ActionPaneBackButton
            label={t('actions.back')}
            onClick={config.backCommand?.onClick ?? (() => navigate(-1))}
            disabled={state.editing}
          />
          <IconButton
            size="small"
            aria-label={t('actions.toggleList')}
            aria-pressed={listPaneVisible}
            onClick={() => setListPaneVisible((visible) => !visible)}
            sx={{
              width: 31,
              height: 31,
              bgcolor: (theme) =>
                listPaneVisible ? enterpriseSurfaces(theme).accent : 'transparent',
              color: (theme) =>
                listPaneVisible
                  ? theme.palette.primary.contrastText
                  : enterpriseSurfaces(theme).accent,
              borderRadius: d365.radius,
              transition: 'background-color 140ms ease, color 140ms ease',
              '&:hover': {
                bgcolor: (theme) =>
                  listPaneVisible
                    ? enterpriseSurfaces(theme).accentStrong
                    : theme.palette.action.hover,
              },
            }}
          >
            <MenuIcon sx={{ fontSize: 17 }} />
          </IconButton>
          {config.actionPaneAfterListContent}
          {!config.readOnly && (
            <EnterpriseCrudActions
              editing={state.editing}
              {...crud}
              saving={state.saving}
              canNew={!config.interactionLocked && !state.saving}
              canEdit={
                Boolean(state.selected) &&
                canEdit &&
                !state.saving &&
                !config.interactionLocked &&
                (!config.canEditRecord ||
                  Boolean(state.selected && config.canEditRecord(state.selected)))
              }
              canDelete={
                Boolean(state.selected) &&
                canDelete &&
                !config.singleRecord &&
                (config.dataSource.type !== 'remote' || Boolean(config.dataSource.delete)) &&
                !state.saving &&
                !config.interactionLocked
              }
              editPermission={config.permissions?.edit}
              savePermission={state.isNew ? config.permissions?.create : config.permissions?.edit}
              newPermission={config.permissions?.create}
              deletePermission={config.permissions?.delete}
              onEdit={state.startEdit}
              onNew={canCreate && !config.singleRecord ? state.startNew : undefined}
              onDelete={() => setDeleteConfirmationOpen(true)}
              onSave={state.save}
              onCancel={state.cancel}
            />
          )}
          {commandEntries.length > 0 && (
            <ActionPaneGroup>
              {commandEntries.map((entry) => {
                if (entry.kind === 'menu') {
                  const menuLabel = entry.menuLabel;
                  return (
                    <ActionPaneMenu
                      key={menuLabel}
                      label={menuLabel}
                      disabled={state.editing}
                      actions={resolvedCommands
                        .filter((command) => command.menuLabel === menuLabel)
                        .map((command) => ({
                          id: command.id,
                          label: command.label,
                          disabled:
                            command.disabled || (command.requiresSelection && !state.selected),
                          onClick: command.onClick
                            ? () => command.onClick?.(state.selected)
                            : undefined,
                        }))}
                    />
                  );
                }
                const command = entry.command;
                const unavailable =
                  state.editing ||
                  command.disabled ||
                  (command.requiresSelection && !state.selected);
                return command.groups?.length ? (
                  <ActionPaneRibbonTrigger
                    key={command.id}
                    id={command.id}
                    label={command.label}
                    groups={command.groups}
                    disabled={unavailable}
                    persistenceKey={command.ribbonPersistenceKey}
                  />
                ) : (
                  <ActionPaneButton
                    key={command.id}
                    label={command.label}
                    disabled={unavailable}
                    onClick={() => command.onClick?.(state.selected)}
                  />
                );
              })}
            </ActionPaneGroup>
          )}
          <ActionPaneGroup>
            <ActionPaneButton
              label={t('common.search', 'Search')}
              icon={<SearchIcon />}
              disabled={state.editing}
              onClick={
                config.onSearch ??
                (() => {
                  setListPaneVisible(true);
                  if (!state.filterVisible) state.toggleFilter();
                })
              }
            />
            {config.showOptionsMenu !== false && (
              <OptionsMenu
                record={state.selected}
                tableName={config.recordTableName ?? title}
                getRecordId={config.getAuditRecordId}
                title={title}
                disabled={state.editing}
              />
            )}
          </ActionPaneGroup>
        </ActionPane>
        <Box sx={documentBodySx}>
          {state.error && !state.records.length && !state.editing ? (
            <ErrorState message={state.error} onRetry={state.refresh} />
          ) : state.loading && !state.records.length ? (
            <LoadingState />
          ) : (
            <ListDetailsLayout
              detailEndPadding={
                config.presentation?.detailEndPadding ??
                ENTERPRISE_LIST_DETAILS_DEFAULTS.detailEndPadding
              }
              editing={displayedEditing}
              values={config.getValues(displayedRecord)}
              yesLabel={labels.yes}
              noLabel={labels.no}
              sections={(sections as DetailSectionConfig[]).map((section) => ({
                ...section,
                columns: section.columns ?? 4,
                visualVariant: section.visualVariant ?? 'legalEntity',
              }))}
              onChange={record ? state.changeValue : () => undefined}
              onFieldEdit={requestFieldEdit}
              canEditField={config.canEditField}
              listWidth={
                config.presentation?.listWidth ?? ENTERPRISE_LIST_DETAILS_DEFAULTS.listWidth
              }
              listMinWidth={config.presentation?.listMinWidth}
              listMaxWidth={config.presentation?.listMaxWidth}
              listResizable={
                config.presentation?.listResizable ?? ENTERPRISE_LIST_DETAILS_DEFAULTS.listResizable
              }
              listPaneVisible={listPaneVisible}
              onListPaneClose={() => setListPaneVisible(false)}
              listWidthStorageKey={
                config.presentation?.listWidthStorageKey ??
                // One width per page type, not per record: record URLs differ by id.
                config.recordTableName ??
                globalThis.location?.pathname
              }
              listPane={listPane}
              listFooter={
                config.listPager && (
                  <Box
                    sx={{
                      display: 'flex',
                      gap: 1,
                      p: 1,
                      borderTop: 1,
                      borderColor: 'divider',
                      flexShrink: 0,
                    }}
                  >
                    <Button
                      size="small"
                      variant="outlined"
                      disabled={config.listPager.previousDisabled ?? !stepRecord(-1)}
                      onClick={config.listPager.onPrevious ?? (() => stepRecord(-1)?.())}
                    >
                      {config.listPager.previousLabel ?? t('common.previous')}
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      disabled={config.listPager.nextDisabled ?? !stepRecord(1)}
                      onClick={config.listPager.onNext ?? (() => stepRecord(1)?.())}
                    >
                      {config.listPager.nextLabel ?? t('common.next')}
                    </Button>
                  </Box>
                )
              }
              header={
                // The gap below the record header (Name/Description) separates it from the
                // first detail section on every list-details page.
                <Box sx={{ mb: ENTERPRISE_LIST_DETAILS_DEFAULTS.recordHeaderSectionGap }}>
                  {config.detailNotice}
                  {config.detailHeader ?? (
                    <RecordHeader
                      onFieldEdit={requestFieldEdit}
                      canEditField={config.canEditField}
                      title={
                        config.recordTitle && record ? config.recordTitle(displayedRecord) : title
                      }
                      subtitle={
                        config.recordTitle && record ? (config.subtitle ?? title) : config.subtitle
                      }
                      status={
                        typeof config.status === 'function'
                          ? config.status(displayedRecord)
                          : config.status
                      }
                      viewLabel={config.viewLabel ?? t('common.standardView', 'Standard view')}
                      yesLabel={labels.yes}
                      noLabel={labels.no}
                      record={displayedRecord}
                      fields={config.headerFields.map((field) =>
                        config.numberSequence && field.id === String(config.numberSequence.field)
                          ? { ...field, disabled: !state.numberSequenceMetadata?.manual }
                          : field
                      )}
                      editing={displayedEditing}
                      maxWidth={config.presentation?.headerMaxWidth}
                      minHeight={config.presentation?.recordHeaderMinHeight}
                      compact={config.presentation?.compactRecordHeader}
                      onChange={record ? state.changeHeader : () => undefined}
                    />
                  )}
                  {state.error && (
                    <Alert severity="error" sx={{ mb: 1 }}>
                      {state.error}
                    </Alert>
                  )}
                  {record && Object.keys(state.validationErrors).length > 0 && (
                    <Alert severity="error" sx={{ mb: 1 }}>
                      <Typography sx={{ fontWeight: 600, fontSize: '0.75rem' }}>
                        {config.validationTitle ??
                          t('validation.correctErrors', 'Please correct the validation errors.')}
                      </Typography>
                      {Object.entries(state.validationErrors).map(([field, message]) => (
                        <Typography key={field} sx={{ fontSize: '0.6875rem' }}>
                          {message}
                        </Typography>
                      ))}
                    </Alert>
                  )}
                </Box>
              }
            />
          )}
          {state.filterPanelOpen && config.advancedFilter && (
            <Box sx={sidePanelSx}>
              <EnterpriseFilterPanel
                title={config.advancedFilter.title ?? t('filters.title')}
                addLabel={config.advancedFilter.addLabel ?? t('actions.add')}
                fieldOptions={
                  config.advancedFilter.fields?.map(({ id, label }) => ({ value: id, label })) ?? [
                    { value: 'default', label: config.advancedFilter.fieldLabel },
                  ]
                }
                conditions={state.draftAdvancedFilters}
                operatorOptions={getFilterOperatorOptions(t)}
                applyLabel={config.advancedFilter.applyLabel ?? t('actions.apply')}
                resetLabel={config.advancedFilter.resetLabel ?? t('actions.reset')}
                onConditionsChange={state.setDraftAdvancedFilters}
                onApply={state.applyAdvancedFilter}
                onReset={state.resetAdvancedFilter}
              />
            </Box>
          )}
          {state.informationPanelOpen && config.relatedInformation && (
            <Box sx={sidePanelSx}>
              <RelatedInformationPanel
                title={config.relatedInformation.title ?? t('relatedInformation.title')}
                sections={config.relatedInformation.sections(state.selected)}
              />
            </Box>
          )}
        </Box>
        <RightUtilityRail
          filterLabel={labels.filter}
          informationLabel={labels.information}
          filterActive={config.advancedFilter ? state.filterPanelOpen : state.filterVisible}
          informationActive={state.informationPanelOpen}
          onFilter={state.toggleFilter}
          onInformation={state.toggleInformation}
          showInformation={Boolean(config.relatedInformation) || Boolean(config.showInformation)}
          disabled={state.editing}
        />
        {dialogs}
        <ConfirmationDialog
          open={deleteConfirmationOpen}
          onClose={() => setDeleteConfirmationOpen(false)}
          onConfirm={() => {
            setDeleteConfirmationOpen(false);
            void state.remove();
          }}
          severity="error"
          title={t('dialogs.confirmDeleteTitle')}
          message={t('dialogs.confirmDeleteOne')}
          confirmLabel={t('actions.delete')}
          cancelLabel={t('actions.cancel')}
          loading={state.saving}
        />
      </PageContainer>
    </PageEditSessionContext.Provider>
  );
}

export function RecordList<T extends ListDetailRecord>({
  records,
  selectedId,
  editing,
  query,
  filterVisible,
  filterLabel,
  filterInputRef,
  getPrimaryText,
  getSecondaryText,
  getProgress,
  progressLabel,
  batchSize = 30,
  headerContent,
  rowHeight = d365.recordListRowHeight,
  showEmpty = false,
  onQueryChange,
  onSelect,
}: {
  records: T[];
  selectedId: string | null;
  editing: boolean;
  query: string;
  filterVisible: boolean;
  filterLabel: string;
  filterInputRef?: React.Ref<HTMLInputElement>;
  getPrimaryText: (record: T) => string;
  getSecondaryText?: (record: T) => string;
  getProgress?: (record: T) => number;
  progressLabel?: string;
  batchSize?: number;
  headerContent?: React.ReactNode;
  rowHeight?: number;
  /** D365 shows "nothing to show" in the list pane itself when it holds no records. */
  showEmpty?: boolean;
  onQueryChange: (value: string) => void;
  onSelect: (record: T) => void;
}) {
  const { t } = useAppTranslation();
  const safeBatchSize = Math.max(1, Math.floor(batchSize));
  const [visibleCount, setVisibleCount] = React.useState(safeBatchSize);
  const loadMoreRef = React.useRef<HTMLDivElement | null>(null);
  const visibleRecords = records.slice(0, visibleCount);
  const hasMore = visibleCount < records.length;

  React.useEffect(() => setVisibleCount(safeBatchSize), [query, records, safeBatchSize]);

  const loadNextBatch = React.useCallback(() => {
    setVisibleCount((current) => Math.min(records.length, current + safeBatchSize));
  }, [records.length, safeBatchSize]);

  React.useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !hasMore || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadNextBatch();
      },
      { root: target.parentElement, rootMargin: '120px 0px' }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, loadNextBatch]);

  const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const target = event.currentTarget;
    if (hasMore && target.scrollHeight - target.scrollTop - target.clientHeight <= 120)
      loadNextBatch();
  };

  return (
    <Box sx={{ height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      {headerContent}
      {filterVisible && (
        <Box sx={{ p: '14px 10px 8px', flexShrink: 0 }}>
          <TextField
            fullWidth
            size="small"
            placeholder={filterLabel}
            inputRef={filterInputRef}
            value={query}
            disabled={editing}
            onChange={(event) => onQueryChange(event.target.value)}
            slotProps={{
              // A placeholder is not an accessible name; label the record-list filter.
              htmlInput: { 'aria-label': filterLabel },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ fontSize: 14 }} />
                  </InputAdornment>
                ),
              },
            }}
            sx={filterSx}
          />
        </Box>
      )}
      <Box
        onScroll={handleScroll}
        sx={{ flex: 1, minHeight: 0, overflowY: 'auto', scrollbarWidth: 'thin' }}
      >
        <List disablePadding>
          {visibleRecords.map((record) => (
            <ListItemButton
              key={record.id}
              selected={record.id === selectedId}
              disabled={editing && record.id !== selectedId}
              onClick={() => onSelect(record)}
              sx={{
                display: 'block',
                px: '10px',
                py: '8px',
                minHeight: rowHeight,
                borderBottom: (theme) => `1px solid ${enterpriseSurfaces(theme).strongBorder}`,
                borderInlineStart: record.id === selectedId ? 4 : 0,
                borderInlineStartColor: (theme) => enterpriseSurfaces(theme).selectedBar,
                '&.Mui-selected, &.Mui-selected:hover': {
                  bgcolor: (theme) => enterpriseSurfaces(theme).selectedRow,
                },
              }}
            >
              <Typography
                noWrap
                dir="auto"
                sx={{
                  fontSize: 15,
                  lineHeight: 1.3,
                  fontWeight: 400,
                  color: (theme) =>
                    record.id === selectedId
                      ? enterpriseSurfaces(theme).accentStrong
                      : theme.palette.text.primary,
                }}
              >
                {getPrimaryText(record)}
              </Typography>
              {getSecondaryText && (
                <Typography
                  dir="auto"
                  sx={{
                    mt: '3px',
                    fontSize: 10,
                    lineHeight: 1.2,
                    color: (theme) =>
                      record.id === selectedId
                        ? enterpriseSurfaces(theme).accentStrong
                        : theme.palette.text.primary,
                  }}
                >
                  {getSecondaryText(record)}
                </Typography>
              )}
              {getProgress ? (
                <Box
                  sx={{
                    mt: 0.75,
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1fr) auto',
                    alignItems: 'center',
                    gap: 0.75,
                  }}
                >
                  <LinearProgress
                    variant="determinate"
                    value={Math.max(0, Math.min(100, getProgress(record)))}
                    aria-label={progressLabel}
                    sx={{ height: 4, borderRadius: 2 }}
                  />
                  <Typography
                    sx={{
                      minWidth: 28,
                      fontSize: 9.5,
                      lineHeight: 1,
                      textAlign: 'end',
                      color: (theme) =>
                        record.id === selectedId
                          ? enterpriseSurfaces(theme).accentStrong
                          : theme.palette.text.primary,
                    }}
                  >
                    {Math.round(Math.max(0, Math.min(100, getProgress(record))))}%
                  </Typography>
                </Box>
              ) : null}
            </ListItemButton>
          ))}
        </List>
        {showEmpty && records.length === 0 && <EmptyDataWatermark />}
        {hasMore && (
          <Box
            ref={loadMoreRef}
            role="status"
            aria-label={t('accessibility.loadingMoreRecords')}
            sx={{ height: 42, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <CircularProgress size={18} />
          </Box>
        )}
      </Box>
    </Box>
  );
}

function RecordHeader<T>({
  title,
  subtitle,
  status,
  viewLabel,
  yesLabel,
  noLabel,
  record,
  fields,
  editing,
  maxWidth,
  minHeight = 0,
  compact = false,
  onChange,
  onFieldEdit,
  canEditField,
}: {
  title: string;
  subtitle?: string;
  status?: React.ReactNode;
  viewLabel?: string;
  yesLabel: string;
  noLabel: string;
  record: T;
  fields: ListDetailsHeaderField<T>[];
  editing: boolean;
  maxWidth?: number;
  minHeight?: number;
  compact?: boolean;
  onChange: (id: string, value: DetailValue) => void;
  onFieldEdit?: (fieldName: string) => void;
  canEditField?: (fieldName: string) => boolean;
}) {
  if (compact)
    return (
      <Box
        sx={{
          px: { xs: 1, sm: 0 },
          py: { xs: 1, sm: 0.75 },
          minHeight: 0,
          borderBottom: '1px solid',
          borderColor: 'divider',
          bgcolor: { xs: '#f3f3f7', sm: 'transparent' },
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: { sm: 'center' },
            flexWrap: 'wrap',
            gap: { xs: 0.25, sm: 0 },
          }}
        >
          {fields.map((field, index) => {
            const value = field.getDisplayValue?.(record) ?? field.getValue(record);
            const editField =
              !editing &&
              !field.disabled &&
              field.type !== 'display' &&
              (!canEditField || canEditField(field.id)) &&
              onFieldEdit
                ? () => onFieldEdit(field.id)
                : undefined;
            const custom = field.render?.({
              value,
              editing: false,
              disabled: true,
              onChange: (next) => onChange(field.id, next),
            });
            return (
              <Box
                key={field.id}
                sx={{
                  display: 'flex',
                  alignItems: 'baseline',
                  minWidth: 0,
                  '&:hover .field-edit-action, &:focus-within .field-edit-action': { opacity: 1 },
                  '&:not(:last-of-type)::after': {
                    content: { xs: 'none', sm: '"|"' },
                    mx: { sm: 1.25 },
                    color: 'text.disabled',
                    fontWeight: 400,
                  },
                }}
              >
                {!field.renderOwnLabel && (
                  <Typography
                    component="span"
                    sx={{ marginInlineEnd: 0.5, fontSize: 12, lineHeight: 1.35, fontWeight: 700 }}
                  >
                    {(field.type === 'select' || field.masterRoute) && !editing ? (
                      <LookupNavigationLabel label={field.label} masterRoute={field.masterRoute} />
                    ) : (
                      field.label
                    )}
                    :
                  </Typography>
                )}
                {custom ?? (
                  <Typography
                    component="span"
                    dir="auto"
                    noWrap
                    title={String(value)}
                    sx={{
                      fontSize: 12,
                      lineHeight: 1.35,
                      color: index === 0 ? 'primary.main' : 'text.primary',
                      textAlign: 'start',
                    }}
                  >
                    {String(value)}
                  </Typography>
                )}
                {editField && (
                  <IconButton
                    className="field-edit-action"
                    size="small"
                    aria-label={`Edit ${field.label}`}
                    onClick={editField}
                    sx={{ opacity: 0, color: (theme) => enterpriseSurfaces(theme).accent, p: 0.25 }}
                  >
                    <EditOutlinedIcon sx={{ fontSize: 13 }} />
                  </IconButton>
                )}
              </Box>
            );
          })}
        </Box>
      </Box>
    );
  const renderField = (field: ListDetailsHeaderField<T>) => {
    const value = editing
      ? field.getValue(record)
      : (field.getDisplayValue?.(record) ?? field.getValue(record));
    const fieldDisabled = field.disabled || field.disabledWhen?.(record);
    const editable = editing && !fieldDisabled && field.type !== 'display';
    const editField =
      !editing &&
      !fieldDisabled &&
      field.type !== 'display' &&
      (!canEditField || canEditField(field.id)) &&
      onFieldEdit
        ? () => onFieldEdit(field.id)
        : undefined;
    return (
      <Box key={field.id}>
        <Typography
          noWrap
          title={field.label}
          sx={{
            mb: '2px',
            fontSize: d365.labelFontSize,
            lineHeight: 1.1,
            color: 'text.primary',
          }}
        >
          {(field.type === 'select' || field.masterRoute) && !editing ? (
            <LookupNavigationLabel label={field.label} masterRoute={field.masterRoute} />
          ) : (
            field.label
          )}
        </Typography>
        {field.type === 'boolean' && !editing ? (
          <EditableViewField
            value={value ? yesLabel : noLabel}
            label={field.label}
            onEdit={editField}
            disabled={fieldDisabled}
          />
        ) : field.type === 'boolean' ? (
          <Box sx={{ display: 'flex', alignItems: 'center', height: d365.fieldControlHeight }}>
            <Switch
              size="small"
              checked={Boolean(value)}
              slotProps={{ input: { 'aria-label': field.label } }}
              disabled={!editable}
              onChange={(_, checked) => onChange(field.id, checked)}
            />
            <Typography sx={{ fontSize: d365.fontSize }}>{value ? yesLabel : noLabel}</Typography>
          </Box>
        ) : editable && field.type === 'select' ? (
          <TextField
            select
            slotProps={{ select: { SelectDisplayProps: { 'aria-label': field.label } } }}
            value={value}
            onChange={(event) => onChange(field.id, event.target.value)}
            sx={headerEditFieldSx}
          >
            {(field.options ?? []).map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        ) : editable ? (
          <TextField
            type={field.type === 'number' ? 'number' : 'text'}
            slotProps={{ htmlInput: { 'aria-label': field.label } }}
            value={value}
            onChange={(event) =>
              onChange(
                field.id,
                field.type === 'number' ? Number(event.target.value) : event.target.value
              )
            }
            sx={headerEditFieldSx}
          />
        ) : (
          <EditableViewField
            value={
              field.type === 'select'
                ? (field.options?.find((option) => option.value === String(value))?.label ?? value)
                : value
            }
            numeric={field.type === 'number'}
            label={field.label}
            lookup={field.type === 'select' || Boolean(field.linkStyle)}
            disabled={fieldDisabled}
            onEdit={editField}
          />
        )}
      </Box>
    );
  };
  // D365 groups header fields under captions (CALENDAR | FISCAL YEAR | ...) when a field names a column.
  const columns = fields.some((field) => field.column !== undefined)
    ? [...new Set(fields.map((field) => String(field.column ?? '')))]
    : null;
  return (
    <Box sx={{ px: 0, minHeight, boxSizing: 'border-box' }}>
      <DocumentHeader title={title} subtitle={subtitle} viewLabel={viewLabel} status={status} />
      {columns ? (
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            columnGap: '10px',
            rowGap: 1,
            mt: '5px',
            maxWidth,
          }}
        >
          {columns.map((column) => {
            const columnFields = fields.filter((field) => String(field.column ?? '') === column);
            const caption = columnFields.find((field) => field.sectionTitle)?.sectionTitle;
            return (
              <Box
                key={column}
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 0.75,
                  width: columnFields[0].width ?? 180,
                }}
              >
                {caption && (
                  <Typography
                    sx={{
                      fontSize: d365.labelFontSize,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                    }}
                  >
                    {caption}
                  </Typography>
                )}
                {columnFields.map(renderField)}
              </Box>
            );
          })}
        </Box>
      ) : (
        <Box
          sx={{
            display: 'grid',
            mt: fields.length ? '5px' : 0,
            width: '100%',
            maxWidth,
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, minmax(0, 1fr))',
              lg: fields.some((field) => field.width)
                ? fields
                    .map((field) =>
                      typeof field.width === 'number'
                        ? `${field.width}px`
                        : (field.width ?? 'minmax(100px, 1fr)')
                    )
                    .join(' ')
                : `repeat(${Math.max(1, Math.min(7, fields.length))},minmax(140px,1fr))`,
            },
            gap: '10px',
          }}
        >
          {fields.map(renderField)}
        </Box>
      )}
    </Box>
  );
}

function LegacyListDetailsPage<T extends ListDetailRecord>({
  title,
  subtitle,
  actionPane,
  dataGridProps,
  detailsPane,
  loading = false,
  selectedId,
  dialogs,
}: LegacyListDetailsProps<T>) {
  const { t } = useAppTranslation();
  const navigate = useNavigate();
  return (
    <PageContainer>
      <PageHeader title={title} subtitle={subtitle} />
      <ActionPane
        endActions={
          <RecordAttachmentsButton
            refTableId={recordTableId(title)}
            refRecId={
              selectedId && Number.isSafeInteger(Number(selectedId)) ? Number(selectedId) : null
            }
          />
        }
      >
        <ActionPaneBackButton label={t('actions.back')} onClick={() => navigate(-1)} />
        {actionPane}
      </ActionPane>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: selectedId ? 5 : 12, lg: selectedId ? 4 : 12 }}>
          <Box sx={{ height: 600, width: '100%' }}>
            <DataGrid height="100%" {...dataGridProps} />
          </Box>
        </Grid>
        {selectedId && (
          <Grid size={{ xs: 12, md: 7, lg: 8 }}>
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: 1,
                border: (theme) => `1px solid ${theme.palette.divider}`,
                minHeight: 600,
              }}
            >
              {loading ? (
                <LoadingState message={t('messages.loadingDetails')} />
              ) : (
                (detailsPane ?? (
                  <EmptyState
                    title={t('messages.selectRecord')}
                    message={t('messages.selectRecordHelp')}
                  />
                ))
              )}
            </Paper>
          </Grid>
        )}
      </Grid>
      {dialogs}
    </PageContainer>
  );
}

const filterSx = {
  '& .MuiInputBase-root': {
    height: d365.recordListFilterHeight,
    minHeight: d365.recordListFilterHeight,
    borderRadius: d365.radius,
    fontSize: d365.fontSize,
  },
  '& .MuiInputAdornment-root': { marginInlineEnd: 0.25 },
};
const headerEditFieldSx = {
  width: '100%',
  mt: '5px',
  '& .MuiInputBase-root': {
    height: d365.fieldControlHeight,
    borderRadius: d365.radius,
    fontSize: d365.fontSize,
  },
  '& .MuiInputBase-input': { px: 0.75, py: 0.25 },
};
const sidePanelSx = {
  position: { xs: 'absolute', lg: 'static' },
  insetInlineEnd: 0,
  top: 0,
  bottom: 0,
  zIndex: 4,
  height: '100%',
  minHeight: 0,
  display: 'flex',
};
const getFilterOperatorOptions = (
  t: (key: string, options?: Record<string, unknown>) => string
) => [
  { value: 'contains' as const, label: t('filters.contains') },
  { value: 'equals' as const, label: t('filters.equals') },
  { value: 'startsWith' as const, label: t('filters.startsWith') },
  { value: 'endsWith' as const, label: t('filters.endsWith') },
  { value: 'notEquals' as const, label: t('filters.notEquals') },
  { value: 'doesNotContain' as const, label: t('filters.doesNotContain') },
];
