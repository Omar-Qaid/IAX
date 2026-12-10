import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Drawer,
  IconButton,
  Menu,
  MenuItem,
  Switch,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
  type Theme,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { DocumentFieldLabel } from '@shared/components/fields/DocumentFieldLabel';
import { FastTab } from '@shared/components/fast-tabs/FastTab';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import type {
  DetailSectionCommand,
  DetailSectionConfig,
  DetailSectionTab,
  DetailValue,
  DetailValues,
} from './types';
import { d365 } from '@shared/constants/enterpriseUiTokens';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { getLogicalDrawerAnchor } from '@modules/Shared/hooks/useLogicalDrawerAnchor';
import { LookupNavigationLabel } from '@shared/components/lookups/LookupNavigationLabel';
import { RecordPreview } from '@shared/components/record-preview';
import { LookupField } from '@shared/components/lookups/LookupField';
import { EditableViewField } from '@shared/components/fields/EditableViewField';
import { FieldPresentationProvider } from '@shared/components/fields/FieldPresentationContext';
import { enterpriseSurfaces } from '@shared/constants/enterpriseSurfaces';
import { ENTERPRISE_LIST_DETAILS_DEFAULTS } from './defaults';

/** Width, in px, of the gap (the resize handle) between the record list and the details. */
const LIST_DETAILS_PANE_GAP = ENTERPRISE_LIST_DETAILS_DEFAULTS.listDetailsPaneGap;

export interface ListDetailsLayoutProps {
  activeTab?: string;
  detailEndPadding?: number;
  listPane: React.ReactNode;
  header: React.ReactNode;
  sections: DetailSectionConfig[];
  values: DetailValues;
  editing: boolean;
  yesLabel: string;
  noLabel: string;
  onChange: (name: string, value: DetailValue) => void;
  onFieldEdit?: (fieldName: string) => void;
  canEditField?: (fieldName: string) => boolean;
  listWidth?: number;
  listMinWidth?: number;
  listMaxWidth?: number;
  listResizable?: boolean;
  listPaneVisible?: boolean;
  onListPaneClose?: () => void;
  listWidthStorageKey?: string;
  /** Rendered under the list, for record-at-a-time navigation. */
  listFooter?: React.ReactNode;
}

/**
 * A section's sub-tabs, as D365 presents one section's fields in tabbed panels.
 * The strip is uncontrolled unless the section supplies `activeTabId`; `children`
 * receives the active tab so the section renders only the groups that belong to it.
 */
function SectionTabs({
  tabs,
  activeTabId,
  onTabChange,
  children,
}: {
  tabs: DetailSectionTab[];
  activeTabId?: string;
  onTabChange?: (tabId: string) => void;
  children: (activeTabId: string | null) => React.ReactNode;
}): React.ReactElement {
  const [internalTabId, setInternalTabId] = useState(tabs[0]?.id ?? null);
  const active = activeTabId ?? internalTabId;
  // A section without sub-tabs renders its groups exactly as before.
  if (tabs.length === 0) return <>{children(null)}</>;
  return (
    <>
      <Box role="tablist" sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 1.25 }}>
        {tabs.map((tab) => {
          const selected = tab.id === active;
          return (
            <Button
              key={tab.id}
              role="tab"
              aria-selected={selected}
              disabled={tab.disabled}
              onClick={() => {
                setInternalTabId(tab.id);
                onTabChange?.(tab.id);
              }}
              size="small"
              sx={{
                textTransform: 'none',
                minWidth: 0,
                px: 0.5,
                fontSize: d365.labelFontSize,
                fontWeight: selected ? 600 : 400,
                color: selected ? 'text.primary' : 'text.secondary',
                borderBottom: 2,
                borderRadius: 0,
                borderColor: selected ? 'primary.main' : 'transparent',
              }}
            >
              {tab.label}
            </Button>
          );
        })}
      </Box>
      {children(active)}
    </>
  );
}

/**
 * A section's own command strip. A command with items opens a menu; one with no
 * handler is disabled and says why, the same contract the action pane uses.
 */
function SectionCommandStrip({
  commands,
  unavailableLabel,
}: {
  commands: DetailSectionCommand[];
  unavailableLabel: string;
}): React.ReactElement {
  const [menu, setMenu] = useState<{ anchor: HTMLElement; command: DetailSectionCommand } | null>(
    null
  );
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5, mb: 1 }}>
      {commands.map((command) => {
        const inert = command.disabled || (!command.onClick && !command.items?.length);
        return (
          <Box
            key={command.id}
            component="span"
            sx={{ display: 'inline-flex' }}
            // A disabled button fires no pointer events, so the hover text lives on the wrapper.
            title={command.tooltip ?? (inert ? unavailableLabel : undefined)}
          >
            <Button
              size="small"
              disabled={inert}
              startIcon={command.icon}
              endIcon={command.items?.length ? <ExpandMoreIcon /> : undefined}
              onClick={(event) =>
                command.items?.length
                  ? setMenu({ anchor: event.currentTarget, command })
                  : command.onClick?.()
              }
              sx={{ textTransform: 'none', minWidth: 0, px: 0.5, fontSize: d365.labelFontSize }}
            >
              {command.label}
            </Button>
          </Box>
        );
      })}
      <Menu anchorEl={menu?.anchor} open={Boolean(menu)} onClose={() => setMenu(null)}>
        {(menu?.command.items ?? []).map((item) => (
          <MenuItem
            key={item.id}
            disabled={item.disabled || !item.onClick}
            onClick={() => {
              item.onClick?.();
              setMenu(null);
            }}
          >
            {item.label}
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
}

export function ListDetailsLayout({
  activeTab,
  detailEndPadding,
  listPane,
  header,
  sections,
  values,
  editing,
  yesLabel,
  noLabel,
  onChange,
  onFieldEdit,
  canEditField,
  listWidth = 264,
  listMinWidth = 176,
  listMaxWidth = 520,
  listResizable = true,
  listPaneVisible = true,
  onListPaneClose,
  listWidthStorageKey,
  listFooter,
}: ListDetailsLayoutProps): React.ReactElement {
  const { t } = useAppTranslation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const storageKey = listWidthStorageKey ? `ixapp.list-details.width.${listWidthStorageKey}` : null;
  const constrainWidth = useCallback(
    (width: number) => Math.min(listMaxWidth, Math.max(listMinWidth, width)),
    [listMaxWidth, listMinWidth]
  );
  const readStoredWidth = useCallback(() => {
    if (!storageKey) return listWidth;
    try {
      const storedWidth = Number(globalThis.localStorage?.getItem(storageKey));
      return Number.isFinite(storedWidth) && storedWidth > 0
        ? constrainWidth(storedWidth)
        : listWidth;
    } catch {
      return listWidth;
    }
  }, [constrainWidth, listWidth, storageKey]);
  const [currentListWidth, setCurrentListWidth] = useState(readStoredWidth);
  const [resizing, setResizing] = useState(false);
  const dragState = useRef<{ startX: number; startWidth: number; direction: 'ltr' | 'rtl' } | null>(
    null
  );

  useEffect(() => setCurrentListWidth(readStoredWidth()), [readStoredWidth]);
  useEffect(() => {
    if (!storageKey) return undefined;
    const timeout = globalThis.setTimeout(() => {
      try {
        globalThis.localStorage?.setItem(storageKey, String(Math.round(currentListWidth)));
      } catch {
        /* Storage can be unavailable in restricted browser contexts. */
      }
    }, 150);
    return () => globalThis.clearTimeout(timeout);
  }, [currentListWidth, storageKey]);

  const startResize = (event: React.PointerEvent<HTMLDivElement>) => {
    dragState.current = {
      startX: event.clientX,
      startWidth: currentListWidth,
      direction: getComputedStyle(event.currentTarget).direction as 'ltr' | 'rtl',
    };
    setResizing(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  };
  const resize = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current) return;
    const delta = event.clientX - dragState.current.startX;
    setCurrentListWidth(
      constrainWidth(
        dragState.current.startWidth + (dragState.current.direction === 'rtl' ? -delta : delta)
      )
    );
  };
  const stopResize = (event: React.PointerEvent<HTMLDivElement>) => {
    dragState.current = null;
    setResizing(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const resizeWithKeyboard = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const direction = getComputedStyle(event.currentTarget).direction;
    const step = event.shiftKey ? 40 : 10;
    if (event.key === 'Home') setCurrentListWidth(listMinWidth);
    else if (event.key === 'End') setCurrentListWidth(listMaxWidth);
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const delta = event.key === 'ArrowRight' ? step : -step;
      setCurrentListWidth((width) =>
        constrainWidth(width + (direction === 'rtl' ? -delta : delta))
      );
    } else return;
    event.preventDefault();
  };

  return (
    <Box
      sx={{
        minHeight: 0,
        flex: 1,
        display: 'flex',
        gap: 0,
        overflow: 'hidden',
        fontFamily: d365.fontFamily,
        color: 'text.primary',
      }}
    >
      {isMobile && (
        <Drawer
          anchor={getLogicalDrawerAnchor('start')}
          open={listPaneVisible}
          onClose={onListPaneClose}
          slotProps={{
            paper: {
              sx: {
                width: 'min(90vw, 360px)',
                maxWidth: 'calc(100vw - 24px)',
                mt: '58px',
                height: 'calc(100% - 58px)',
              },
            },
          }}
        >
          {listPane}
          {listFooter}
        </Drawer>
      )}
      {listPaneVisible && (
        <Box
          sx={{
            width: currentListWidth,
            flexShrink: 0,
            display: { xs: 'none', md: 'flex' },
            bgcolor: 'background.paper',
            border: 1,
            borderColor: 'divider',
            borderRadius: '9px',
            overflow: 'hidden',
            boxShadow: '0 1px 4px rgba(0,0,0,.14)',
            willChange: resizing ? 'width' : 'auto',
            transition: resizing ? 'none' : 'width 160ms ease-out',
            flexDirection: 'column',
          }}
        >
          <Box sx={{ minHeight: 0, flex: 1, overflow: 'hidden' }}>{listPane}</Box>
          {listFooter}
        </Box>
      )}
      {listPaneVisible && listResizable && (
        <Box
          role="separator"
          aria-label={t('accessibility.resizeRecordList')}
          aria-orientation="vertical"
          aria-valuemin={listMinWidth}
          aria-valuemax={listMaxWidth}
          aria-valuenow={Math.round(currentListWidth)}
          tabIndex={0}
          onPointerDown={startResize}
          onPointerMove={resize}
          onPointerUp={stopResize}
          onPointerCancel={stopResize}
          onDoubleClick={() => setCurrentListWidth(listWidth)}
          onKeyDown={resizeWithKeyboard}
          sx={{
            width: LIST_DETAILS_PANE_GAP,
            flexShrink: 0,
            position: 'relative',
            zIndex: 1,
            display: { xs: 'none', md: 'flex' },
            alignItems: 'stretch',
            justifyContent: 'center',
            cursor: 'col-resize',
            touchAction: 'none',
            userSelect: 'none',
            outline: 'none',
            '&::before': { content: '""', position: 'absolute', insetBlock: 0, insetInline: -4 },
            '&::after': {
              content: '""',
              width: resizing ? 2 : 1,
              bgcolor: resizing ? 'primary.main' : 'transparent',
              borderRadius: 1,
              opacity: resizing ? 1 : 0,
              transition: 'background-color 120ms ease, width 120ms ease, opacity 120ms ease',
            },
            '&:hover::after, &:focus-visible::after': {
              width: 2,
              bgcolor: 'primary.main',
              opacity: 1,
            },
          }}
        />
      )}
      {listPaneVisible && !listResizable && (
        <Box
          sx={{ width: LIST_DETAILS_PANE_GAP, flexShrink: 0, display: { xs: 'none', md: 'block' } }}
        />
      )}
      <Box
        sx={{
          minWidth: 0,
          minHeight: 0,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <Box data-details-fixed-header sx={{ flexShrink: 0 }}>
          {header}
        </Box>
        <Box
          data-details-scroll-region
          id={activeTab ? 'enterprise-detail-panel' : undefined}
          role={activeTab ? 'tabpanel' : undefined}
          aria-labelledby={activeTab ? `enterprise-detail-panel-${activeTab}-tab` : undefined}
          sx={{
            minHeight: 0,
            flex: 1,
            overflowY: 'auto',
            overscrollBehaviorY: 'contain',
            overflowX: 'hidden',
            paddingInlineEnd:
              detailEndPadding != null ? `${detailEndPadding}px` : { xs: 0, sm: 1, md: '28px' },
            scrollbarWidth: 'thin',
          }}
        >
          {sections.map((section) => {
            const legalEntity = section.visualVariant === 'legalEntity';
            if (section.hideHeader)
              return (
                <Box
                  key={section.id}
                  sx={{
                    mb: `${d365.sectionGap}px`,
                    display:
                      activeTab && section.tab && section.tab !== activeTab ? 'none' : undefined,
                  }}
                >
                  {section.content}
                </Box>
              );
            return (
              <FastTab
                key={section.id}
                sx={{
                  display:
                    activeTab && section.tab && section.tab !== activeTab ? 'none' : undefined,
                }}
                title={section.title}
                appearance={legalEntity ? 'legalEntity' : 'enterprise'}
                defaultExpanded={section.defaultExpanded ?? true}
                expanded={section.expanded}
                onExpandedChange={section.onExpandedChange}
                detailsSx={{
                  p: section.detailsPadding,
                  minHeight: section.minHeight,
                  boxSizing: 'border-box',
                }}
                summary={
                  Boolean(section.summaryItems?.length) && (
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        marginInlineStart: 'auto',
                        paddingInlineStart: 2,
                        paddingInlineEnd: 1.5,
                        minWidth: 0,
                        overflow: 'hidden',
                      }}
                    >
                      {section.summaryItems?.map((item, index) => (
                        <Typography
                          component="span"
                          key={item.id}
                          title={item.label}
                          aria-label={item.label}
                          sx={{
                            fontSize: 11,
                            lineHeight: '20px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            maxWidth: 220,
                            px: 1.25,
                            borderInlineStart: index ? 1 : undefined,
                            borderColor: 'divider',
                            color: item.accent ? 'primary.main' : 'text.primary',
                          }}
                        >
                          {item.value ?? '-'}
                        </Typography>
                      ))}
                    </Box>
                  )
                }
              >
                {section.commands?.length ? (
                  <SectionCommandStrip
                    commands={section.commands}
                    unavailableLabel={t('common.notAvailableYet')}
                  />
                ) : null}
                {section.link && <Box sx={{ mb: 1 }}>{section.link}</Box>}
                {section.content ?? (
                  <SectionTabs
                    tabs={section.tabs ?? []}
                    activeTabId={section.activeTabId}
                    onTabChange={section.onTabChange}
                  >
                    {(activeTabId) => (
                      <Box
                        sx={{
                          display: 'grid',
                          gridTemplateColumns: {
                            xs: 'minmax(0, 1fr)',
                            sm: 'repeat(2, minmax(0, 1fr))',
                            lg: 'repeat(auto-fit, minmax(180px, 1fr))',
                            xl:
                              section.gridTemplateColumns ??
                              `repeat(${section.columns ?? Math.min(5, section.groups?.length ?? 1)}, minmax(120px,1fr))`,
                          },
                          justifyContent: section.gridTemplateColumns ? 'start' : 'space-between',
                          columnGap: section.columnGap ?? 3,
                          rowGap: 1,
                        }}
                      >
                        {(section.groups ?? [])
                          .filter((group) => !group.tab || group.tab === activeTabId)
                          .map((group) => (
                            <Box
                              key={group.id}
                              role={group.title ? 'group' : undefined}
                              aria-label={group.title || undefined}
                              sx={{
                                minWidth: 0,
                                maxWidth: '100%',
                                width: { xs: '100%', xl: group.width },
                                gridColumn: { xs: 'auto', xl: group.column },
                              }}
                            >
                              {(group.title ||
                                section.groups?.some((candidate) => candidate.title)) && (
                                <Typography
                                  aria-hidden={!group.title}
                                  sx={{
                                    mb: 1.25,
                                    fontSize: d365.labelFontSize,
                                    fontWeight: 700,
                                    lineHeight: 1.5,
                                    textTransform: 'uppercase',
                                    visibility: group.title ? 'visible' : 'hidden',
                                  }}
                                >
                                  {group.title || '\u00a0'}
                                </Typography>
                              )}
                              <Box
                                sx={{
                                  display: 'grid',
                                  gridTemplateColumns: group.columns
                                    ? {
                                        xs: 'minmax(0, 1fr)',
                                        sm: `repeat(${Math.min(2, group.columns)}, minmax(0, 1fr))`,
                                        lg: `repeat(${group.columns}, minmax(0, 1fr))`,
                                      }
                                    : '1fr',
                                  columnGap: 2,
                                  rowGap: '10px',
                                }}
                              >
                                {group.fields.map((field) => {
                                  const value = values[field.name];
                                  // A section can own its edit state (document pages with their own Save/Cancel).
                                  const fieldEditing = section.editing ?? editing;
                                  const editable =
                                    fieldEditing && !field.disabled && field.type !== 'display';
                                  const sectionTitle =
                                    field.sectionTitle ??
                                    (legalEntity && field.name === 'timeZone'
                                      ? 'TIME ZONE'
                                      : undefined);
                                  const fieldLabel =
                                    legalEntity && field.name === 'timeZone'
                                      ? 'Time zone'
                                      : field.label;
                                  const editField =
                                    !fieldEditing &&
                                    !field.disabled &&
                                    field.type !== 'display' &&
                                    (!canEditField || canEditField(field.name)) &&
                                    onFieldEdit
                                      ? () => onFieldEdit(field.name)
                                      : undefined;
                                  return (
                                    <Box
                                      key={field.name}
                                      sx={{
                                        minWidth: 0,
                                        maxWidth: '100%',
                                        width: { xs: '100%', lg: field.width ?? '100%' },
                                        gridColumn: { xs: 'auto', lg: field.column },
                                        gridRow: { xs: 'auto', lg: field.row },
                                      }}
                                    >
                                      {sectionTitle && (
                                        <Typography
                                          sx={{
                                            mt: '10px',
                                            mb: '8px',
                                            fontFamily: d365.fontFamily,
                                            fontSize: 12,
                                            lineHeight: 1.2,
                                            fontWeight: 700,
                                            textTransform: 'uppercase',
                                            color: 'text.primary',
                                          }}
                                        >
                                          {sectionTitle}
                                        </Typography>
                                      )}
                                      {(!field.renderOwnLabel ||
                                        (!fieldEditing &&
                                          field.render &&
                                          field.type === 'select')) && (
                                        <DocumentFieldLabel
                                          title={fieldLabel}
                                          lookup={Boolean(
                                            field.masterRoute ||
                                            field.previewEntity ||
                                            field.type === 'select'
                                          )}
                                        >
                                          {/* Open details on master fields in view mode only (D365). */}
                                          {(field.type === 'select' || field.masterRoute) &&
                                          !fieldEditing ? (
                                            <LookupNavigationLabel
                                              label={fieldLabel}
                                              masterRoute={field.masterRoute}
                                            />
                                          ) : (
                                            fieldLabel
                                          )}
                                        </DocumentFieldLabel>
                                      )}
                                      {/* D365 record preview for master-data fields (resolved by masterRoute). */}
                                      <RecordPreview
                                        masterRoute={field.masterRoute}
                                        entity={field.previewEntity}
                                        recordKey={
                                          typeof value === 'string' || typeof value === 'number'
                                            ? value
                                            : null
                                        }
                                        option={(() => {
                                          const match = field.options?.find(
                                            (option) => option.value === String(value ?? '')
                                          );
                                          return match
                                            ? {
                                                code: String(match.value),
                                                name: String(match.label),
                                              }
                                            : null;
                                        })()}
                                      >
                                        {!fieldEditing &&
                                        field.render &&
                                        field.type === 'select' ? (
                                          <EditableViewField
                                            value={
                                              field.formatValue?.(value) ??
                                              field.options?.find(
                                                (option) => option.value === String(value)
                                              )?.label ??
                                              String(value ?? '')
                                            }
                                            lookup
                                            label={fieldLabel}
                                            onEdit={editField}
                                            disabled={field.disabled}
                                          />
                                        ) : field.render ? (
                                          <FieldPresentationProvider
                                            viewMode={!fieldEditing}
                                            masterRoute={field.masterRoute}
                                          >
                                            <Box
                                              sx={{
                                                position: 'relative',
                                                '&:hover .field-edit-action, &:focus-within .field-edit-action':
                                                  { opacity: 1 },
                                              }}
                                            >
                                              {field.render({
                                                value,
                                                editing: fieldEditing,
                                                disabled: !editable,
                                                onChange: (nextValue) =>
                                                  onChange(field.name, nextValue),
                                              })}
                                              {editField && (
                                                <IconButton
                                                  className="field-edit-action"
                                                  size="small"
                                                  aria-label={`Edit ${fieldLabel}`}
                                                  onClick={editField}
                                                  sx={{
                                                    position: 'absolute',
                                                    insetInlineEnd: 0,
                                                    bottom: 0,
                                                    opacity: 0,
                                                    color: 'primary.main',
                                                    p: 0.25,
                                                  }}
                                                >
                                                  <EditOutlinedIcon sx={{ fontSize: 13 }} />
                                                </IconButton>
                                              )}
                                            </Box>
                                          </FieldPresentationProvider>
                                        ) : field.type === 'boolean' ? (
                                          <Box
                                            sx={{
                                              display: 'flex',
                                              alignItems: 'center',
                                              height: d365.fieldControlHeight,
                                              '& .field-edit-action': { opacity: 0 },
                                              '&:hover .field-edit-action, &:focus-within .field-edit-action':
                                                { opacity: 1 },
                                            }}
                                          >
                                            {field.booleanVariant === 'checkbox' ? (
                                              <Checkbox
                                                size="small"
                                                checked={Boolean(value)}
                                                slotProps={{ input: { 'aria-label': fieldLabel } }}
                                                disabled={!editable}
                                                onChange={(_, checked) =>
                                                  onChange(field.name, checked)
                                                }
                                                sx={{ p: 0, marginInlineEnd: '6px' }}
                                              />
                                            ) : (
                                              <Switch
                                                size="small"
                                                checked={Boolean(value)}
                                                slotProps={{ input: { 'aria-label': fieldLabel } }}
                                                disabled={!editable}
                                                onChange={(_, checked) =>
                                                  onChange(field.name, checked)
                                                }
                                                sx={
                                                  legalEntity ? legalEntitySwitchSx : d365SwitchSx
                                                }
                                              />
                                            )}
                                            <Typography
                                              sx={{
                                                marginInlineStart: legalEntity ? '6px' : 0,
                                                fontFamily: d365.fontFamily,
                                                fontSize: d365.fontSize,
                                              }}
                                            >
                                              {value ? yesLabel : noLabel}
                                            </Typography>
                                            {editField && (
                                              <IconButton
                                                className="field-edit-action"
                                                size="small"
                                                aria-label={`Edit ${fieldLabel}`}
                                                onClick={editField}
                                                sx={{ p: 0.25, color: 'primary.main' }}
                                              >
                                                <EditOutlinedIcon sx={{ fontSize: 13 }} />
                                              </IconButton>
                                            )}
                                          </Box>
                                        ) : editable && field.type === 'select' ? (
                                          <Box sx={legalEntity ? legalEntityFieldSx : editFieldSx}>
                                            <LookupField
                                              name={field.name}
                                              label={fieldLabel}
                                              externalLabel
                                              value={String(value ?? '')}
                                              variant={legalEntity ? 'standard' : 'outlined'}
                                              options={(field.options ?? []).map((option) => ({
                                                id: option.value,
                                                code: option.value,
                                                name: option.label,
                                              }))}
                                              queryKey={[
                                                'list-details-lookup',
                                                field.name,
                                                field.options,
                                              ]}
                                              fetchPage={async ({
                                                pageNumber,
                                                pageSize,
                                                search,
                                              }) => {
                                                const matches = (field.options ?? []).filter(
                                                  (option) =>
                                                    `${option.value} ${option.label}`
                                                      .toLocaleLowerCase()
                                                      .includes(search.trim().toLocaleLowerCase())
                                                );
                                                return {
                                                  data: matches
                                                    .slice(
                                                      (pageNumber - 1) * pageSize,
                                                      pageNumber * pageSize
                                                    )
                                                    .map((option) => ({
                                                      id: option.value,
                                                      code: option.value,
                                                      name: option.label,
                                                    })),
                                                  pageNumber,
                                                  totalPages: Math.max(
                                                    1,
                                                    Math.ceil(matches.length / pageSize)
                                                  ),
                                                  totalRecords: matches.length,
                                                };
                                              }}
                                              sideMode="server"
                                              searchable
                                              lazyLoading
                                              pageSize={50}
                                              onChange={(selected) =>
                                                onChange(field.name, String(selected ?? ''))
                                              }
                                            />
                                          </Box>
                                        ) : editable ? (
                                          <TextField
                                            variant={legalEntity ? 'standard' : 'outlined'}
                                            type={
                                              field.type === 'number'
                                                ? 'number'
                                                : field.type === 'date'
                                                  ? 'date'
                                                  : 'text'
                                            }
                                            multiline={field.multiline}
                                            rows={field.multiline ? (field.rows ?? 4) : undefined}
                                            slotProps={{ htmlInput: { 'aria-label': fieldLabel } }}
                                            value={value ?? ''}
                                            onChange={(event) =>
                                              onChange(
                                                field.name,
                                                field.type === 'number'
                                                  ? Number(event.target.value)
                                                  : event.target.value
                                              )
                                            }
                                            sx={
                                              legalEntity
                                                ? field.multiline
                                                  ? legalEntityMultilineSx
                                                  : legalEntityFieldSx
                                                : field.multiline
                                                  ? multilineFieldSx
                                                  : editFieldSx
                                            }
                                          />
                                        ) : (
                                          <EditableViewField
                                            value={
                                              field.formatValue?.(value) ??
                                              (field.type === 'select'
                                                ? (field.options?.find(
                                                    (option) => option.value === String(value)
                                                  )?.label ?? value)
                                                : value)
                                            }
                                            numeric={field.type === 'number'}
                                            disabled={field.disabled}
                                            lookup={
                                              field.type === 'select' ||
                                              Boolean(field.masterRoute?.trim()) ||
                                              Boolean(field.previewEntity) ||
                                              Boolean(field.linkStyle) ||
                                              (legalEntity && field.name === 'languageId')
                                            }
                                            label={fieldLabel}
                                            onEdit={editField}
                                          />
                                        )}
                                      </RecordPreview>
                                    </Box>
                                  );
                                })}
                              </Box>
                            </Box>
                          ))}
                      </Box>
                    )}
                  </SectionTabs>
                )}
              </FastTab>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
}

const editFieldSx = {
  width: '100%',
  '& .MuiInputBase-root': {
    height: d365.fieldControlHeight,
    borderRadius: d365.radius,
    fontSize: d365.fontSize,
  },
  '& .MuiInputBase-input': { px: 0.75, py: 0.25 },
};
const multilineFieldSx = {
  width: '100%',
  '& .MuiInputBase-root': {
    minHeight: 119,
    alignItems: 'flex-start',
    borderRadius: d365.radius,
    fontSize: d365.fontSize,
    p: 0,
  },
  '& textarea': { p: '5px 7px' },
};
const legalEntityFieldSx = {
  width: '100%',
  '& .MuiInputBase-root': {
    height: d365.fieldControlHeight,
    fontFamily: d365.fontFamily,
    fontSize: d365.fontSize,
  },
  '& .MuiInputBase-input': { px: 0.5, py: 0.25 },
  '& .MuiInput-underline:before': (theme: Theme) => ({
    borderBottomColor: enterpriseSurfaces(theme).strongBorder,
  }),
  '& .MuiInput-underline:after': (theme: Theme) => ({
    borderBottomColor: enterpriseSurfaces(theme).accent,
  }),
};
const legalEntityMultilineSx = {
  ...legalEntityFieldSx,
  '& .MuiInputBase-root': {
    minHeight: 119,
    alignItems: 'flex-start',
    fontFamily: d365.fontFamily,
    fontSize: d365.fontSize,
  },
  '& textarea': { p: '5px 7px' },
};
const d365SwitchSx = {
  width: 35,
  height: 20,
  p: '3px',
  marginInlineEnd: 0.25,
  transform: 'translateY(-5px)',
  '& .MuiSwitch-switchBase': { p: '5px', '&.Mui-checked': { transform: 'translateX(14px)' } },
  '& .MuiSwitch-thumb': { width: 10, height: 10 },
  '& .MuiSwitch-track': {
    borderRadius: 8,
    border: (theme: Theme) => `1px solid ${enterpriseSurfaces(theme).strongBorder}`,
    bgcolor: 'background.paper',
    opacity: 1,
  },
  '& .Mui-checked + .MuiSwitch-track': {
    bgcolor: (theme: Theme) => `${theme.palette.text.secondary} !important`,
    opacity: '1 !important',
  },
};
const legalEntitySwitchSx = {
  width: 36,
  height: 20,
  p: 0,
  '& .MuiSwitch-switchBase': {
    p: '3px',
    '&.Mui-checked': { transform: 'translateX(16px)', color: '#fff' },
  },
  '& .MuiSwitch-thumb': { width: 14, height: 14 },
  '& .MuiSwitch-track': {
    borderRadius: '10px',
    bgcolor: (theme: Theme) => theme.palette.text.secondary,
    opacity: '1 !important',
  },
  '& .Mui-disabled + .MuiSwitch-track': { opacity: '1 !important' },
};
