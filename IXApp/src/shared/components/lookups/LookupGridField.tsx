import React, { useEffect, useState, useMemo, useRef, useLayoutEffect } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import type { FieldValues, Path } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Box, FormHelperText } from '@mui/material';
import LockIcon from '@mui/icons-material/LockOutlined';

import { LookupGrid } from './LookupGrid';
import { filterLocalizedColumns } from '@shared/utilities/localizeColumns';
import { usePermissions } from '@core/auth/usePermissions';
import type { LookupGridFieldProps, LookupGridFieldBaseProps, LookupValue } from './types';

function LookupGridFieldInner<T extends object>({
  value,
  onChange,
  errorMessage,
  columns,
  queryKey,
  fetchPage,
  fetchById,
  valueField = 'id' as keyof T,
  labelField = 'name' as keyof T,
  labelFieldAr = 'nameAlias' as keyof T,
  label,
  masterRoute,
  placeholder,
  disabled,
  required,
  fullWidth = true,
  size = 'small',
  pageSize,
  actions,
  permissionModule,
  permissionResource,
  gridCell = false,
  previewEntity,
  popupWidth,
}: LookupGridFieldBaseProps<T>) {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language.startsWith('ar');
  const displayField = (isRtl ? labelFieldAr : labelField) as keyof T;

  const { hasPermission, isAdmin } = usePermissions();
  const hasAccess =
    permissionModule && permissionResource
      ? isAdmin || hasPermission(permissionModule, permissionResource, 'View')
      : true;

  const localizedColumns = useMemo(() => filterLocalizedColumns(columns, isRtl), [columns, isRtl]);
  const [selectedRow, setSelectedRow] = useState<T | null>(null);

  const fetchByIdRef = useRef(fetchById);
  useLayoutEffect(() => {
    fetchByIdRef.current = fetchById;
  });

  useEffect(() => {
    let cancelled = false;
    if (value == null || value === 0 || value === '') {
      setSelectedRow(null);
      return;
    }
    setSelectedRow((prev) => (prev && String(prev[valueField]) === String(value) ? prev : null));
    const fn = fetchByIdRef.current;
    if (fn) {
      fn(value)
        .then((row) => {
          if (!cancelled) setSelectedRow(row);
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [value, valueField]);

  const hasValue = value != null && value !== 0 && value !== '';
  const currentRow =
    selectedRow && String(selectedRow[valueField]) === String(value) ? selectedRow : null;
  const displayText = currentRow
    ? String(currentRow[displayField] ?? '').trim() || String(currentRow[labelField] ?? '')
    : hasValue
      ? String(value)
      : '';

  return (
    <Box sx={{ width: fullWidth ? '100%' : undefined }}>
      <LookupGrid<T>
        value={hasValue ? value : null}
        displayText={displayText}
        onChange={(val, row) => {
          onChange(val, row);
          setSelectedRow(row);
        }}
        columns={localizedColumns}
        fetchPage={fetchPage}
        queryKey={queryKey}
        valueField={valueField}
        labelField={displayField}
        label={label}
        masterRoute={masterRoute}
        placeholder={placeholder}
        error={errorMessage}
        disabled={disabled || !hasAccess}
        required={required}
        fullWidth={fullWidth}
        size={size}
        pageSize={pageSize}
        actions={actions}
        gridCell={gridCell}
        popupWidth={popupWidth}
        previewEntity={previewEntity}
      />
      {!hasAccess && permissionModule && permissionResource && (
        <FormHelperText
          sx={{ mx: 0, display: 'flex', alignItems: 'center', gap: 0.5, color: 'warning.main' }}
        >
          <LockIcon sx={{ fontSize: '0.75rem' }} />
          {t('errors.no_permission') || 'No permission to view source data'}
        </FormHelperText>
      )}
    </Box>
  );
}

function LookupGridFieldWrapper<T extends object, TFieldValues extends FieldValues = FieldValues>(
  props: LookupGridFieldProps<T, TFieldValues>
) {
  const { name, control: controlProp, error, ...rest } = props;
  const formContext = useFormContext<TFieldValues>();
  const control = controlProp || formContext?.control;

  const errorMessage = typeof error === 'string' ? error : error?.message;

  // A value/onChange pair is controlled by the caller. Do not let an
  // unrelated parent FormProvider capture selection and clear events.
  if (!control || (!controlProp && props.onChange)) {
    return (
      <LookupGridFieldInner<T>
        {...rest}
        value={props.value}
        onChange={(value, row) => props.onChange?.(value, row)}
        errorMessage={errorMessage}
      />
    );
  }

  return (
    <Controller
      name={name as Path<TFieldValues>}
      control={control}
      render={({ field, fieldState }) => (
        <LookupGridFieldInner<T>
          {...rest}
          value={field.value as LookupValue<T> | null | undefined}
          onChange={(val, row) => {
            field.onChange(val);
            props.onChange?.(val, row);
          }}
          errorMessage={fieldState.error?.message || errorMessage}
        />
      )}
    />
  );
}

export const LookupGridField = React.memo(LookupGridFieldWrapper) as typeof LookupGridFieldWrapper;
