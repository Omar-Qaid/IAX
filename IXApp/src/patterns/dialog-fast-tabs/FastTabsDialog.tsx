import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  IconButton,
  MenuItem,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import HelpOutlineIcon from '@mui/icons-material/Help';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useUnsavedChanges } from '@shared/hooks/useUnsavedChanges';
import { FastTab } from '@shared/components/fast-tabs/FastTab';
import { deepEqual } from '@core/utilities/deepEqual';
import { LookupNavigationLabel } from '@shared/components/lookups/LookupNavigationLabel';
import { lookupValueSx } from '@shared/components/lookups/lookupValueStyle';
import { errorMessage } from '@core/errors/errorMessage';

export type FastTabValue = string | number | boolean;

/** D365 quick-create form tokens: 24px inputs with a neutral 1px border, 10-11px captions. */
const D365 = {
  border: '#8a8886',
  divider: '#c8c6c4',
  readOnlyBg: '#f3f2f1',
  inputHeight: 24,
  columnWidth: 205,
  columnGap: 2.5,
} as const;
export interface FastTabOption {
  value: string | number;
  label: string;
}
export interface FastTabField {
  name: string;
  label: string;
  masterRoute?: string;
  /** `boolean` renders a D365 Yes/No switch. */
  type?: 'text' | 'select' | 'multiline' | 'date' | 'number' | 'display' | 'boolean';
  required?: boolean;
  disabled?: boolean;
  options?: FastTabOption[];
  optionsGetter?: (values: Record<string, FastTabValue>) => FastTabOption[];
  valueGetter?: (values: Record<string, FastTabValue>) => FastTabValue;
  width?: number | string;
  rows?: number;
  /** Column (1-based) of a section laid out with `columns`; fields stack top-down in it. */
  column?: number;
  /** Upper-case group caption shown above this field, as D365 FastTabs head their groups. */
  group?: string;
}
export interface FastTabSection {
  id: string;
  title: string;
  fields: FastTabField[];
  defaultExpanded?: boolean;
  summary?: React.ReactNode;
  /** Lay the fields out in this many columns, each field placed by its `column`. */
  columns?: number;
}

export type FastTabsSubmitMode = 'save' | 'save-and-open';

export interface FastTabsDialogProps<TValues extends Record<string, FastTabValue>> {
  open: boolean;
  title: string;
  viewLabel: string;
  sections: FastTabSection[];
  initialValues: () => TValues;
  resetKey?: string | number;
  validate?: (values: TValues) => Record<string, string> | Promise<Record<string, string>>;
  onSubmit: (values: TValues, mode: FastTabsSubmitMode) => void | Promise<void>;
  saveLabel: string;
  saveAndOpenLabel?: string;
  cancelLabel: string;
  closeLabel?: string;
  helpLabel?: string;
  onHelp?: () => void;
  placement?: 'center' | 'top-start';
  embedded?: boolean;
  loading?: boolean;
  loadError?: string | null;
  onLoadRetry?: () => void;
  retryLabel?: string;
  canSave?: boolean;
  onFieldChange?: (name: string, value: FastTabValue, values: TValues) => Partial<TValues> | void;
  onCancel: () => void;
  yesLabel?: string;
  noLabel?: string;
}

export function FastTabsDialog<TValues extends Record<string, FastTabValue>>({
  open,
  title,
  viewLabel,
  sections,
  initialValues,
  resetKey,
  validate,
  onSubmit,
  saveLabel,
  saveAndOpenLabel,
  cancelLabel,
  closeLabel = 'Close',
  helpLabel = 'Help',
  onHelp,
  placement = 'center',
  embedded = false,
  loading = false,
  loadError,
  onLoadRetry,
  retryLabel = 'Retry',
  canSave = true,
  onFieldChange,
  onCancel,
  yesLabel = 'Yes',
  noLabel = 'No',
}: FastTabsDialogProps<TValues>): React.ReactElement {
  const initialValuesRef = useRef(initialValues);
  useEffect(() => {
    initialValuesRef.current = initialValues;
  }, [initialValues]);
  const [values, setValues] = useState<TValues>(() => initialValues());
  const [pristineValues, setPristineValues] = useState<TValues>(() => initialValues());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open) {
      const next = initialValuesRef.current();
      setValues(next);
      setPristineValues(next);
      setErrors({});
      setSubmitError('');
      setSaving(false);
    }
  }, [open, resetKey]);
  const dirty = !deepEqual(values, pristineValues);
  useUnsavedChanges(open && dirty);
  const changeValue = (name: string, value: FastTabValue) => {
    const changed = { ...values, [name]: value };
    const additional = onFieldChange?.(name, value, changed);
    setValues({ ...changed, ...additional });
    setErrors((current) => {
      const next = { ...current };
      delete next[name];
      return next;
    });
  };
  const submit = async (mode: FastTabsSubmitMode) => {
    const nextErrors = (await validate?.(values)) ?? {};
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSaving(true);
    setSubmitError('');
    try {
      await onSubmit(values, mode);
    } catch (reason: unknown) {
      setSubmitError(errorMessage(reason));
    } finally {
      setSaving(false);
    }
  };
  const renderField = (field: FastTabField) => (
    <Box key={field.name} sx={{ minWidth: 0 }}>
      {field.group && (
        <Typography
          sx={{ fontSize: '0.625rem', fontWeight: 700, textTransform: 'uppercase', mb: 0.75 }}
        >
          {field.group}
        </Typography>
      )}
      <Typography
        sx={{
          mb: 0.5,
          display: 'flex',
          alignItems: 'center',
          gap: 0.5,
          fontSize: '0.625rem',
          lineHeight: 1.3,
          color: 'text.secondary',
        }}
      >
        {field.type === 'select' ? (
          <LookupNavigationLabel label={field.label} masterRoute={field.masterRoute} />
        ) : (
          field.label
        )}
        {field.required && (
          <Box component="span" sx={{ color: 'error.main', fontSize: '0.75rem', lineHeight: 1 }}>
            *
          </Box>
        )}
      </Typography>
      {field.type === 'boolean' ? (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: D365.inputHeight }}>
          <Switch
            size="small"
            sx={{
              width: 40,
              height: 20,
              p: 0,
              '& .MuiSwitch-switchBase': {
                p: '4px',
                '&.Mui-checked': { transform: 'translateX(20px)' },
              },
              '& .MuiSwitch-thumb': {
                width: 12,
                height: 12,
                boxShadow: 'none',
                bgcolor: '#323130',
              },
              '& .Mui-checked .MuiSwitch-thumb': { bgcolor: '#fff' },
              '& .MuiSwitch-track': {
                borderRadius: 10,
                border: `1px solid ${D365.border}`,
                bgcolor: 'transparent',
                opacity: '1 !important',
              },
              '& .Mui-checked + .MuiSwitch-track': { bgcolor: '#605e5c', borderColor: '#605e5c' },
              '& .Mui-disabled .MuiSwitch-thumb': { bgcolor: '#a19f9d' },
              '& .Mui-checked.Mui-disabled .MuiSwitch-thumb': { bgcolor: '#fff' },
            }}
            checked={Boolean(field.valueGetter?.(values) ?? values[field.name])}
            disabled={saving || field.disabled}
            onChange={(event) => changeValue(field.name, event.target.checked)}
            slotProps={{ input: { 'aria-label': field.label } }}
          />
          <Typography sx={{ fontSize: '0.8125rem' }}>
            {(field.valueGetter?.(values) ?? values[field.name]) ? yesLabel : noLabel}
          </Typography>
        </Box>
      ) : (
        <TextField
          type={field.type === 'date' || field.type === 'number' ? field.type : undefined}
          select={field.type === 'select'}
          multiline={field.type === 'multiline'}
          rows={field.type === 'multiline' ? (field.rows ?? 4) : undefined}
          value={field.valueGetter?.(values) ?? values[field.name] ?? ''}
          disabled={saving || field.disabled || field.type === 'display'}
          error={Boolean(errors[field.name])}
          helperText={errors[field.name]}
          slotProps={{
            input: { 'aria-label': field.label, 'aria-required': field.required },
          }}
          onChange={(event) =>
            changeValue(
              field.name,
              field.type === 'number' && event.target.value !== ''
                ? Number(event.target.value)
                : event.target.value
            )
          }
          sx={{
            width: { xs: '100%', sm: field.width ?? '100%' },
            maxWidth: '100%',
            '& .MuiInputBase-root': {
              minHeight: field.type === 'multiline' ? 112 : D365.inputHeight,
              height: field.type === 'multiline' ? undefined : D365.inputHeight,
              borderRadius: '2px',
              fontSize: '0.8125rem',
              bgcolor:
                field.disabled || field.type === 'display' ? D365.readOnlyBg : 'background.paper',
            },
            '& .MuiOutlinedInput-notchedOutline': { borderColor: D365.border, top: 0 },
            '& .MuiOutlinedInput-notchedOutline legend': { display: 'none' },
            '& .MuiInputBase-input': { px: 0.75, py: '2px', height: 'auto', lineHeight: '18px' },
            '& .MuiSelect-icon': { fontSize: 18, right: 2 },
            '& .MuiFormHelperText-root': { mx: 0, fontSize: '0.65rem' },
            ...lookupValueSx(
              field.type === 'select' ? (field.valueGetter?.(values) ?? values[field.name]) : ''
            ),
          }}
        >
          {(field.optionsGetter?.(values) ?? field.options ?? []).map((option) => (
            <MenuItem key={String(option.value)} value={option.value} sx={{ fontSize: '0.78rem' }}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      )}
    </Box>
  );
  const topStart = placement === 'top-start';
  const content = (
    <>
      <Box sx={{ px: { xs: 1.5, sm: 3 }, pt: 1, pb: 1.75, flexShrink: 0 }}>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.25 }}>
          {onHelp && (
            <IconButton size="small" aria-label={helpLabel} onClick={onHelp}>
              <HelpOutlineIcon sx={{ fontSize: 18 }} />
            </IconButton>
          )}
          <IconButton size="small" aria-label={closeLabel} disabled={saving} onClick={onCancel}>
            <CloseIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Box>
        {viewLabel && (
          <Typography
            sx={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 0.25 }}
          >
            {viewLabel}
            <ExpandMoreIcon sx={{ fontSize: 14 }} />
          </Typography>
        )}
        <Typography component="h2" sx={{ fontSize: '0.95rem', fontWeight: 600, mt: 0.25 }}>
          {title}
        </Typography>
      </Box>
      <DialogContent
        sx={{
          px: { xs: 1.5, sm: 3 },
          py: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          '&::-webkit-scrollbar': { width: 8 },
          '&::-webkit-scrollbar-thumb': { bgcolor: '#999', borderRadius: 4 },
        }}
      >
        {loading && (
          <Box sx={{ py: 1.5, display: 'grid', placeItems: 'center' }}>
            <CircularProgress size={22} />
          </Box>
        )}
        {loadError && (
          <Alert
            severity="error"
            sx={{ mb: 1 }}
            action={
              onLoadRetry ? (
                <Button color="inherit" size="small" onClick={onLoadRetry}>
                  {retryLabel}
                </Button>
              ) : undefined
            }
          >
            {loadError}
          </Alert>
        )}
        {submitError && (
          <Alert severity="error" sx={{ mb: 1 }}>
            {submitError}
          </Alert>
        )}
        {sections.map((section) => (
          <FastTab
            key={section.id}
            title={section.title}
            summary={section.summary}
            appearance="enterprise"
            defaultExpanded={section.defaultExpanded ?? true}
            detailsSx={{ px: 1, pt: 1.5, pb: 2 }}
            sx={{
              border: 0,
              boxShadow: 'none',
              bgcolor: 'transparent',
              borderTop: '1px solid #edebe9',
              '&::before': { display: 'none' },
              '& > .MuiAccordionSummary-root': {
                minHeight: 36,
                px: 1,
                borderBottom: `1px solid ${D365.divider}`,
                '& .MuiAccordionSummary-content': { my: 0 },
                '& .page-section-title': { fontSize: '0.8125rem', fontWeight: 600 },
                '& .MuiAccordionSummary-expandIconWrapper': {
                  width: 22,
                  height: 22,
                  display: 'grid',
                  placeItems: 'center',
                  border: `1px solid ${D365.border}`,
                  borderRadius: '2px',
                  transform: 'rotate(180deg)',
                  '&.Mui-expanded': { transform: 'none' },
                  '& svg': { fontSize: 16 },
                },
              },
            }}
          >
            {section.columns ? (
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: '1fr',
                    sm: `repeat(${section.columns}, minmax(0, ${D365.columnWidth}px))`,
                  },
                  justifyContent: 'start',
                  columnGap: D365.columnGap,
                  rowGap: 1.05,
                }}
              >
                {Array.from({ length: section.columns }, (_, index) => (
                  <Box key={index} sx={{ display: 'grid', rowGap: 1.05, alignContent: 'start' }}>
                    {section.fields
                      .filter((field) => (field.column ?? 1) === index + 1)
                      .map(renderField)}
                  </Box>
                ))}
              </Box>
            ) : (
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                  columnGap: 5.75,
                  rowGap: 1.05,
                }}
              >
                {section.fields.map(renderField)}
              </Box>
            )}
          </FastTab>
        ))}
      </DialogContent>
      <DialogActions sx={{ px: 2, py: 1.25, flexShrink: 0, gap: 0.5 }}>
        <Button
          variant="contained"
          size="small"
          disableElevation
          sx={{
            minWidth: 50,
            height: 24,
            px: 1.5,
            fontSize: '0.8125rem',
            borderRadius: '2px',
            textTransform: 'none',
          }}
          disabled={!canSave || saving}
          startIcon={saving ? <CircularProgress size={13} /> : undefined}
          onClick={() => void submit('save')}
        >
          {saveLabel}
        </Button>
        {saveAndOpenLabel && (
          <Button
            variant="outlined"
            size="small"
            disabled={!canSave || saving}
            endIcon={<ExpandMoreIcon />}
            onClick={() => void submit('save-and-open')}
          >
            {saveAndOpenLabel}
          </Button>
        )}
        <Button
          variant="outlined"
          size="small"
          disabled={saving}
          onClick={onCancel}
          sx={{
            minWidth: 50,
            height: 24,
            px: 1,
            fontSize: '0.8125rem',
            borderRadius: '2px',
            textTransform: 'none',
            color: 'text.primary',
            borderColor: D365.border,
          }}
        >
          {cancelLabel}
        </Button>
      </DialogActions>
    </>
  );
  if (embedded)
    return (
      <Box
        sx={(theme) => ({
          width: '100%',
          height: '100dvh',
          bgcolor: 'background.paper',
          display: 'flex',
          flexDirection: 'column',
          direction: theme.direction,
          textAlign: 'start',
        })}
      >
        {content}
      </Box>
    );
  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onCancel}
      maxWidth={false}
      fullWidth
      sx={
        topStart
          ? {
              '& .MuiDialog-container': {
                alignItems: 'flex-start',
                justifyContent: (theme) => (theme.direction === 'rtl' ? 'flex-end' : 'flex-start'),
              },
            }
          : undefined
      }
      slotProps={{
        paper: {
          sx: (theme) => ({
            width: { xs: '100vw', sm: 600 },
            maxWidth: topStart ? '100vw' : 'calc(100vw - 24px)',
            height: { xs: '100dvh', sm: 850 },
            maxHeight: topStart ? '100dvh' : 'calc(100dvh - 24px)',
            borderRadius: 0,
            m: topStart ? 0 : { xs: 0, sm: 1.5 },
            direction: theme.direction,
            textAlign: 'start',
          }),
        },
      }}
    >
      {content}
    </Dialog>
  );
}
