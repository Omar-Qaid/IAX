import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Box,
  IconButton,
  InputAdornment,
  Paper,
  Portal,
  ClickAwayListener,
  TextField,
  CircularProgress,
  Typography,
  Divider,
  Button,
} from '@mui/material';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import CloseIcon from '@mui/icons-material/Close';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useTranslation } from 'react-i18next';
import { localizedName } from '@shared/utilities/localizedName';

import type { GridLookupProps, GridLookupColumn, LookupValue } from './types';
import { useLookupGridField } from '@shared/hooks/useLookupGridField';
import { lookupValueSx } from './lookupValueStyle';
import { LookupDisplayField } from './LookupDisplayField';
import { RecordPreview } from '@shared/components/record-preview';
import { useFieldViewMode } from '@shared/components/fields/FieldPresentationContext';

const DEFAULT_PAGE_SIZE = 50;
const DEFAULT_ROW_HEIGHT = 30;
const HEADER_HEIGHT = 32;
/** D365 lookup popup tokens. */
const D365_LOOKUP = {
  border: '#c8c6c4',
  headerDivider: '#edebe9',
  selected: '#cfe4fa',
  hover: '#f3f2f1',
  text: '#323130',
  accent: '#2266e3',
} as const;

const getLookupValue = <T extends object>(row: T, field: keyof T | string): unknown =>
  (row as Record<PropertyKey, unknown>)[field];

export function LookupGrid<T extends object>({
  value,
  displayText,
  onChange,
  columns,
  fetchPage,
  queryKey,
  valueField = 'id' as keyof T,
  labelField: _labelField = 'name' as keyof T,
  label,
  masterRoute,
  placeholder,
  error,
  disabled,
  required: _required,
  fullWidth = true,
  size = 'small',
  pageSize = DEFAULT_PAGE_SIZE,
  rowHeight = DEFAULT_ROW_HEIGHT,
  popupWidth,
  popupMaxHeight = 360,
  searchDebounceMs = 300,
  showClearButton = true,
  actions,
  gridCell = false,
  previewEntity,
}: GridLookupProps<T>) {
  const viewMode = useFieldViewMode();
  const { t, i18n } = useTranslation();
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const fieldInputRef = useRef<HTMLInputElement | null>(null);

  const [open, setOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  // D365: lookups open sorted by their first column; a header click sorts by it, again reverses.
  const [sort, setSort] = useState<{ field: string; descending: boolean }>(() => ({
    field: String(columns[0]?.field ?? ''),
    descending: false,
  }));
  const toggleSort = (field: string) =>
    setSort((current) =>
      current.field === field
        ? { field, descending: !current.descending }
        : { field, descending: false }
    );
  const [activeIndex, setActiveIndex] = useState(-1);

  const {
    rows: loadedRows,
    totalRecords,
    debouncedSearch,
    isLoading,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useLookupGridField<T>({
    queryKey,
    fetchPage,
    enabled: open,
    pageSize,
    search: searchInput,
    debounceMs: searchDebounceMs,
    sortBy: sort.field,
    sortDescending: sort.descending,
  });

  // Loaded rows in the chosen order too, so a server that ignores the sort still shows it.
  const rows = React.useMemo(() => {
    if (!sort.field) return loadedRows;
    const direction = sort.descending ? -1 : 1;
    return [...loadedRows].sort(
      (a, b) =>
        direction *
        String(getLookupValue(a, sort.field as keyof T) ?? '').localeCompare(
          String(getLookupValue(b, sort.field as keyof T) ?? ''),
          undefined,
          { numeric: true, sensitivity: 'base' }
        )
    );
  }, [loadedRows, sort]);
  const rowCount = rows.length + (hasNextPage ? 1 : 0);

  // TanStack Virtual returns mutable functions by design; React Compiler safely skips this component.
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan: 8,
  });

  useEffect(() => {
    const items = virtualizer.getVirtualItems();
    const last = items[items.length - 1];
    if (!last) return;
    if (last.index >= rows.length - 1 && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
    // Virtual items are maintained by the virtualizer outside React state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [virtualizer.getVirtualItems(), rows.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  useEffect(() => {
    setActiveIndex(rows.length ? 0 : -1);
  }, [debouncedSearch, rows.length]);

  useEffect(() => {
    if (open && rows.length === 0 && !isFetching && !isLoading) {
      refetch();
    }
  }, [open, rows.length, isFetching, isLoading, refetch]);

  useLayoutEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      virtualizer.measure();
    });
    return () => cancelAnimationFrame(raf);
  }, [open, virtualizer]);

  const handleOpen = useCallback(() => {
    if (disabled) return;
    setOpen(true);
    // D365: the field itself is the filter; typing in it narrows the list.
    window.setTimeout(() => fieldInputRef.current?.focus(), 0);
  }, [disabled]);

  const handleClose = useCallback(() => {
    setOpen(false);
    setSearchInput('');
  }, []);

  const handleSelect = useCallback(
    (row: T) => {
      onChange((row[valueField] ?? null) as LookupValue<T> | null, row);
      handleClose();
    },
    [onChange, valueField, handleClose]
  );

  const handleClear = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onChange(null, null);
      setSearchInput('');
    },
    [onChange]
  );

  const scrollActiveIntoView = useCallback(
    (index: number) => {
      if (index < 0) return;
      virtualizer.scrollToIndex(index, { align: 'auto' });
    },
    [virtualizer]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!open) {
        if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleOpen();
        }
        return;
      }
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setActiveIndex((i) => {
            const next = Math.min(rows.length - 1, i + 1);
            scrollActiveIntoView(next);
            return next;
          });
          break;
        case 'ArrowUp':
          e.preventDefault();
          setActiveIndex((i) => {
            const next = Math.max(0, i - 1);
            scrollActiveIntoView(next);
            return next;
          });
          break;
        case 'Home':
          e.preventDefault();
          setActiveIndex(0);
          scrollActiveIntoView(0);
          break;
        case 'End':
          e.preventDefault();
          setActiveIndex(rows.length - 1);
          scrollActiveIntoView(rows.length - 1);
          break;
        case 'PageDown':
          e.preventDefault();
          setActiveIndex((i) => {
            const next = Math.min(rows.length - 1, i + 10);
            scrollActiveIntoView(next);
            return next;
          });
          break;
        case 'PageUp':
          e.preventDefault();
          setActiveIndex((i) => {
            const next = Math.max(0, i - 10);
            scrollActiveIntoView(next);
            return next;
          });
          break;
        case 'Enter':
          e.preventDefault();
          if (activeIndex >= 0 && rows[activeIndex]) handleSelect(rows[activeIndex]);
          break;
        case 'Escape':
          e.preventDefault();
          handleClose();
          break;
      }
    },
    [open, rows, activeIndex, handleOpen, handleClose, handleSelect, scrollActiveIntoView]
  );

  const resolvedDisplay = displayText ?? (value != null ? String(value) : '');
  const totalColumnFlex = columns.reduce((s, c) => s + (c.flex ?? 0), 0);

  const columnStyle = (col: GridLookupColumn<T>): React.CSSProperties => {
    if (col.width != null) return { width: col.width, flex: '0 0 auto' };
    if (col.flex != null) return { flex: `${col.flex} ${col.flex} 0`, minWidth: 0 };
    if (totalColumnFlex === 0) return { flex: '1 1 0', minWidth: 0 };
    return { flex: '0 0 auto', minWidth: 0 };
  };

  const FLEX_COL_MIN = 120;
  const contentMinWidth = columns.reduce((sum, c) => {
    if (typeof c.width === 'number') return sum + c.width;
    if (typeof c.width === 'string') return sum + FLEX_COL_MIN;
    return sum + FLEX_COL_MIN;
  }, 0);

  const renderCell = (col: GridLookupColumn<T>, row: T) => {
    if (col.render) return col.render(row);
    if ((col.field === 'name' || col.field === 'nameAlias') && 'name' in row) {
      const name = getLookupValue(row, 'name');
      const nameAlias = getLookupValue(row, 'nameAlias');
      return localizedName(
        {
          name: typeof name === 'string' ? name : '',
          nameAlias: typeof nameAlias === 'string' ? nameAlias : null,
        },
        col.field === 'nameAlias' || i18n.dir() === 'rtl'
      );
    }
    const v = getLookupValue(row, col.field);
    return v == null ? '' : String(v);
  };

  const [pos, setPos] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
    placementY: 'bottom' | 'top';
    placementX: 'left' | 'right';
  }>({
    top: 0,
    left: 0,
    width: 0,
    maxHeight: popupMaxHeight,
    placementY: 'bottom',
    placementX: 'left',
  });

  const popupRef = useRef<HTMLDivElement | null>(null);

  const recalcPosition = useCallback(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 8;
    const gap = 4;
    const minHeightFloor = 160;
    const minWidthFloor = 280;
    const comfortableBelow = 240;

    const desiredWidth =
      typeof popupWidth === 'number'
        ? popupWidth
        : typeof popupWidth === 'string'
          ? rect.width
          : // D365: the popup is as wide as its columns (plus the row bar, menu and scrollbar).
            Math.max(rect.width, 320, contentMinWidth + 40);
    const width = Math.max(minWidthFloor, Math.min(desiredWidth, vw - margin * 2));

    let left = rect.left;
    let placementX: 'left' | 'right' = 'left';

    if (left + width > vw - margin) {
      const rightAligned = rect.right - width;
      if (rightAligned >= margin) {
        left = rightAligned;
        placementX = 'right';
      } else {
        left = Math.max(margin, vw - width - margin);
        placementX = 'right';
      }
    }
    if (left < margin) left = margin;

    const spaceBelow = vh - rect.bottom - gap - margin;
    const spaceAbove = rect.top - gap - margin;
    const needed = popupMaxHeight;

    let placementY: 'bottom' | 'top' = 'bottom';
    let top = rect.bottom + gap;
    let maxHeight = Math.min(needed, spaceBelow);

    const comfortBelow = Math.min(needed, comfortableBelow);
    const shouldFlipUp = spaceBelow < comfortBelow && spaceAbove > spaceBelow;

    if (shouldFlipUp) {
      placementY = 'top';
      maxHeight = Math.max(minHeightFloor, Math.min(needed, spaceAbove));
      const actualH = popupRef.current?.offsetHeight ?? 0;
      const renderedH = actualH > 0 ? Math.min(actualH, maxHeight) : maxHeight;
      top = rect.top - gap - renderedH;
    } else {
      maxHeight = Math.max(minHeightFloor, Math.min(needed, spaceBelow));
      top = rect.bottom + gap;
    }

    maxHeight = Math.max(minHeightFloor, maxHeight);
    const popupH = popupRef.current?.offsetHeight ?? maxHeight;
    const clampH = Math.min(popupH, maxHeight);
    if (top + clampH > vh - margin) top = Math.max(margin, vh - margin - clampH);
    if (top < margin) top = margin;

    setPos((prev) =>
      prev.top === top &&
      prev.left === left &&
      prev.width === width &&
      prev.maxHeight === maxHeight &&
      prev.placementY === placementY &&
      prev.placementX === placementX
        ? prev
        : { top, left, width, maxHeight, placementY, placementX }
    );
  }, [popupWidth, popupMaxHeight, contentMinWidth]);

  useLayoutEffect(() => {
    if (!open) return;
    recalcPosition();

    let rafId: number | null = null;
    const schedule = () => {
      if (rafId != null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        recalcPosition();
      });
    };

    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    window.addEventListener('orientationchange', schedule);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    if (ro) {
      if (anchorRef.current) ro.observe(anchorRef.current);
      if (popupRef.current) ro.observe(popupRef.current);
      ro.observe(document.documentElement);
    }

    const initialRaf = requestAnimationFrame(schedule);

    return () => {
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('orientationchange', schedule);
      if (ro) ro.disconnect();
      if (rafId != null) cancelAnimationFrame(rafId);
      cancelAnimationFrame(initialRaf);
    };
  }, [open, recalcPosition]);

  useEffect(() => {
    if (open) recalcPosition();
  }, [open, rows.length, recalcPosition]);

  // The record preview is keyed by the stored value (a code), not the shown text.
  const previewKey = typeof value === 'string' || typeof value === 'number' ? value : null;
  if (viewMode)
    return (
      <LookupDisplayField
        label={label ? t(label) : ''}
        value={resolvedDisplay}
        masterRoute={masterRoute}
        previewEntity={previewEntity}
        previewKey={previewKey}
      />
    );

  return (
    <Box sx={{ width: fullWidth ? '100%' : undefined }}>
      <RecordPreview entity={previewEntity} masterRoute={masterRoute} recordKey={previewKey}>
        <TextField
          ref={anchorRef}
          // In a grid cell the column header is the label and the cell draws the
          // only border, so render a borderless input named by aria-label.
          variant={gridCell ? 'standard' : 'outlined'}
          label={
            // Open-details lives on the view-mode value (LookupDisplayField), not the editor.
            label && !gridCell ? t(label) : undefined
          }
          fullWidth={fullWidth}
          size={size}
          disabled={disabled}
          error={!!error}
          helperText={error ? t(error) : undefined}
          inputRef={fieldInputRef}
          value={open ? searchInput : resolvedDisplay}
          placeholder={
            open ? resolvedDisplay : placeholder ? t(placeholder) : t('common.select', 'Select...')
          }
          onChange={(event) => {
            setSearchInput(event.target.value);
            if (!open) handleOpen();
          }}
          onClick={handleOpen}
          onKeyDown={handleKeyDown}
          slotProps={{
            ...(gridCell && label ? { htmlInput: { 'aria-label': t(label) } } : {}),
            input: {
              ...(gridCell ? { disableUnderline: true } : {}),
              readOnly: disabled,
              endAdornment: (
                <InputAdornment position="end">
                  {showClearButton && !gridCell && value != null && !disabled && (
                    <IconButton
                      size="small"
                      onClick={handleClear}
                      aria-label={
                        t('common.clear') === 'common.clear' ? 'Clear' : t('common.clear')
                      }
                    >
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  )}
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (open) handleClose();
                      else handleOpen();
                    }}
                    disabled={disabled}
                    aria-label={t('common.open') === 'common.open' ? 'Open' : t('common.open')}
                  >
                    {gridCell ? (
                      // D365 grid cells use a thin chevron.
                      <KeyboardArrowDownIcon
                        sx={{
                          fontSize: 18,
                          transition: 'transform 120ms',
                          transform: open ? 'rotate(180deg)' : 'none',
                        }}
                      />
                    ) : (
                      <ArrowDropDownIcon
                        sx={{
                          transition: 'transform 120ms',
                          transform: open ? 'rotate(180deg)' : 'none',
                        }}
                      />
                    )}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
          sx={{
            bgcolor: gridCell ? 'transparent' : 'background.paper',
            cursor: disabled ? 'not-allowed' : 'pointer',
            ...lookupValueSx(value),
            ...(gridCell
              ? {
                  '& .MuiInputBase-root': { height: 28, fontSize: 13 },
                  '& .MuiInputBase-input': { py: 0 },
                }
              : {}),
          }}
        />
      </RecordPreview>

      {open && (
        <Portal>
          <ClickAwayListener onClickAway={handleClose}>
            <Paper
              ref={popupRef}
              // Grids treat clicks here as inside the editing row.
              data-grid-popup=""
              elevation={0}
              // The popup is a portal inside the field's own cell, so without this its
              // clicks reach the cell's handlers (row selection, the record link).
              // Key events still bubble: the field's handler drives arrows and Enter.
              onClick={(event) => event.stopPropagation()}
              onDoubleClick={(event) => event.stopPropagation()}
              onMouseDown={(event) => {
                event.stopPropagation();
                // Keep focus in the field: a grid cell ends its edit when focus leaves it,
                // which would drop the row picked here.
                event.preventDefault();
              }}
              style={{ top: pos.top, left: pos.left, width: pos.width }}
              sx={{
                position: 'fixed',
                maxHeight: pos.maxHeight,
                zIndex: 1500,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                minHeight: 0,
                transformOrigin: `${pos.placementY === 'top' ? 'bottom' : 'top'} ${pos.placementX}`,
                border: `1px solid ${D365_LOOKUP.border}`,
                borderRadius: '2px',
                boxShadow: '0 3.2px 7.2px rgba(0,0,0,.13), 0 0.6px 1.8px rgba(0,0,0,.11)',
                color: D365_LOOKUP.text,
              }}
            >
              <Box
                ref={scrollRef}
                sx={{
                  position: 'relative',
                  maxHeight: popupMaxHeight,
                  overflow: 'auto',
                  flex: '1 1 auto',
                  minHeight: 0,
                }}
              >
                <Box sx={{ minWidth: contentMinWidth, width: '100%' }}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      height: HEADER_HEIGHT,
                      px: 0.5,
                      bgcolor: 'background.paper',
                      fontSize: 12,
                      fontWeight: 600,
                      color: D365_LOOKUP.text,
                      borderBottom: `1px solid ${D365_LOOKUP.headerDivider}`,
                      position: 'sticky',
                      top: 0,
                      zIndex: 2,
                      minWidth: contentMinWidth,
                    }}
                  >
                    {columns.map((col) => (
                      <Box
                        key={String(col.field)}
                        role="columnheader"
                        tabIndex={0}
                        aria-sort={
                          sort.field === String(col.field)
                            ? sort.descending
                              ? 'descending'
                              : 'ascending'
                            : 'none'
                        }
                        onClick={() => toggleSort(String(col.field))}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            event.stopPropagation();
                            toggleSort(String(col.field));
                          }
                        }}
                        sx={{
                          cursor: 'pointer',
                          userSelect: 'none',
                          '&:hover': { bgcolor: D365_LOOKUP.hover },
                          ...columnStyle(col),
                          px: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: col.align === 'right' ? 'flex-end' : 'space-between',
                          overflow: 'hidden',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {t(col.header)}
                        </Box>
                        {/* D365 marks the sorted column and its direction. */}
                        {sort.field === String(col.field) &&
                          (sort.descending ? (
                            <ArrowDownwardIcon
                              aria-hidden
                              sx={{ fontSize: 13, color: 'text.secondary', flexShrink: 0 }}
                            />
                          ) : (
                            <ArrowUpwardIcon
                              aria-hidden
                              sx={{ fontSize: 13, color: 'text.secondary', flexShrink: 0 }}
                            />
                          ))}
                      </Box>
                    ))}
                    <MoreVertIcon
                      aria-hidden
                      sx={{ fontSize: 16, color: 'text.secondary', flexShrink: 0, ml: 'auto' }}
                    />
                  </Box>
                  {isLoading ? (
                    <Box sx={{ p: 3, textAlign: 'center' }}>
                      <CircularProgress size={22} />
                    </Box>
                  ) : rows.length === 0 ? (
                    <Box sx={{ p: 3, textAlign: 'center', color: 'text.disabled', fontSize: 13 }}>
                      {t('common.noResults') || 'No results'}
                    </Box>
                  ) : (
                    <Box
                      sx={{
                        height: virtualizer.getTotalSize(),
                        width: '100%',
                        position: 'relative',
                        minWidth: contentMinWidth,
                      }}
                    >
                      {(virtualizer.getVirtualItems().length > 0
                        ? virtualizer.getVirtualItems()
                        : rows.map((_, index) => ({
                            index,
                            key: index,
                            start: index * rowHeight,
                            size: rowHeight,
                          }))
                      ).map((vRow) => {
                        const isLoaderRow = vRow.index >= rows.length;
                        const row = rows[vRow.index];
                        const selected = !isLoaderRow && row && row[valueField] === value;
                        const active = vRow.index === activeIndex;
                        return (
                          <Box
                            key={vRow.key}
                            onMouseEnter={() => setActiveIndex(vRow.index)}
                            onClick={() => row && handleSelect(row)}
                            sx={{
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              right: 0,
                              transform: `translateY(${vRow.start}px)`,
                              height: vRow.size,
                              display: 'flex',
                              alignItems: 'center',
                              px: 0.5,
                              fontSize: 13,
                              cursor: 'pointer',
                              bgcolor: selected || active ? D365_LOOKUP.selected : 'transparent',
                              '&:hover': {
                                bgcolor:
                                  selected || active ? D365_LOOKUP.selected : D365_LOOKUP.hover,
                              },
                              color: 'inherit',
                              borderInlineStart: '3px solid',
                              borderInlineStartColor:
                                selected || active ? D365_LOOKUP.accent : 'transparent',
                              fontWeight: 400,
                            }}
                          >
                            {isLoaderRow ? (
                              <Box sx={{ flex: 1, textAlign: 'center', color: 'text.disabled' }}>
                                <CircularProgress size={14} sx={{ mr: 1 }} />
                                {t('common.loadingMore')}
                              </Box>
                            ) : (
                              columns.map((col) => (
                                <Box
                                  key={String(col.field)}
                                  sx={{
                                    ...columnStyle(col),
                                    px: 1,
                                    textAlign: col.align ?? 'start',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                  title={String(getLookupValue(row, col.field) ?? '')}
                                >
                                  {renderCell(col, row!)}
                                </Box>
                              ))
                            )}
                          </Box>
                        );
                      })}
                    </Box>
                  )}
                </Box>
              </Box>

              {/* D365 lookups have no footer; one is shown only for lookup actions (e.g. New). */}
              {actions?.length ? (
                <>
                  <Divider />
                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      px: 1.5,
                      py: 0.75,
                      bgcolor: 'grey.50',
                    }}
                  >
                    <Typography variant="caption" color="text.secondary">
                      {isFetching && !isFetchingNextPage
                        ? t('common.loading') || 'Loading...'
                        : `${rows.length} / ${totalRecords}`}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      <Button size="small" onClick={() => refetch()} disabled={isFetching}>
                        {t('common.refresh')}
                      </Button>
                      {actions?.map((a) => (
                        <Button
                          key={a.label}
                          size="small"
                          startIcon={a.icon}
                          onClick={a.onClick}
                          disabled={a.disabled}
                        >
                          {t(a.label)}
                        </Button>
                      ))}
                    </Box>
                  </Box>
                </>
              ) : null}
            </Paper>
          </ClickAwayListener>
        </Portal>
      )}
    </Box>
  );
}
