import type React from 'react';
import type { QueryKey } from '@tanstack/react-query';
import type { Control, FieldError, FieldPath, FieldValues } from 'react-hook-form';

export interface LookupOption {
  id: string | number;
  code: string;
  name: string;
  nameAlias?: string | null;
  description?: string;
  [key: string]: unknown;
}

export interface GridLookupColumn<T extends object = Record<string, unknown>> {
  field: keyof T | string;
  header: string;
  headerAr?: string;
  headerEn?: string;
  width?: number | string;
  flex?: number;
  align?: 'left' | 'center' | 'right';
  render?: (row: T) => React.ReactNode;
  hidden?: boolean;
  showInRtl?: boolean;
  showInLtr?: boolean;
}

export interface GridLookupAction {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}

export interface LookupPage<T> {
  data: T[];
  pageNumber: number;
  totalPages: number;
  totalRecords: number;
}

export type LookupValue<T extends object> = Extract<T[keyof T], string | number>;

export type FetchPageFn<T> = (params: {
  pageNumber: number;
  pageSize: number;
  search: string;
  /** Column the user sorted by (a lookup column field) and its direction; optional for servers. */
  sortBy?: string;
  sortDescending?: boolean;
  signal?: AbortSignal;
}) => Promise<LookupPage<T>>;

export interface GridLookupProps<T extends object> {
  value: LookupValue<T> | null | undefined;
  displayText?: string;
  onChange: (value: LookupValue<T> | null, row: T | null) => void;

  columns: GridLookupColumn<T>[];
  fetchPage: FetchPageFn<T>;
  queryKey: QueryKey;

  valueField?: keyof T;
  labelField?: keyof T;

  label?: string;
  masterRoute?: string;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  fullWidth?: boolean;
  size?: 'small' | 'medium';

  pageSize?: number;
  rowHeight?: number;
  popupWidth?: number | string;
  popupMaxHeight?: number;
  searchDebounceMs?: number;
  showClearButton?: boolean;
  actions?: GridLookupAction[];
  /** Render inside a data-grid cell: no label or outline; the cell draws the only border. */
  gridCell?: boolean;
  /** D365 hover/focus card for the referenced master record (a registered entity). */
  previewEntity?: string;
}

export interface LookupGridFieldProps<
  T extends object,
  TFieldValues extends FieldValues = FieldValues,
> {
  name: FieldPath<TFieldValues>;
  label?: string;
  masterRoute?: string;
  control?: Control<TFieldValues>;
  value?: LookupValue<T> | null;
  onChange?: (value: LookupValue<T> | null, row?: T | null) => void;
  error?: FieldError | { message?: string } | string;

  columns: GridLookupColumn<T>[];
  queryKey: QueryKey;

  fetchPage: (params: {
    pageNumber: number;
    pageSize: number;
    search: string;
    sortBy?: string;
    sortDescending?: boolean;
    signal?: AbortSignal;
  }) => Promise<{
    data: T[];
    pageNumber: number;
    totalPages: number;
    totalRecords: number;
  }>;

  fetchById?: (id: LookupValue<T>) => Promise<T | null>;

  valueField?: keyof T;
  labelField?: keyof T;
  labelFieldAr?: keyof T;

  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  fullWidth?: boolean;
  size?: 'small' | 'medium';
  pageSize?: number;
  actions?: GridLookupAction[];
  /** Render inside a data-grid cell: no label or outline; the cell draws the only border. */
  gridCell?: boolean;
  /** D365 hover/focus card for the referenced master record (a registered entity). */
  previewEntity?: string;
  permissionModule?: string;
  permissionResource?: string;
  /** Popup width (px or CSS); defaults to the columns' total width. */
  popupWidth?: number | string;
}

export interface LookupGridFieldBaseProps<T extends object> extends Omit<
  LookupGridFieldProps<T, FieldValues>,
  'control' | 'name' | 'error'
> {
  value: LookupValue<T> | null | undefined;
  onChange: (value: LookupValue<T> | null, row?: T | null) => void;
  errorMessage?: string;
}

export interface LookupFieldProps<TFieldValues extends FieldValues = FieldValues> {
  /** The select lookup's label is rendered by its parent; retain its accessible name. */
  externalLabel?: boolean;
  name?: FieldPath<TFieldValues>;
  label: string;
  /** Optional destination for the label's master-record navigation icon. */
  masterRoute?: string;
  value?: string | number | (string | number)[] | null;
  onChange?: (
    value: string | number | (string | number)[] | null,
    option?: LookupOption | LookupOption[]
  ) => void;
  options?: LookupOption[];
  onFetchOptions?: (search: string) => Promise<LookupOption[]>;
  fetchPage?: FetchPageFn<LookupOption>;
  queryKey?: QueryKey;
  searchable?: boolean;
  sideMode?: 'client' | 'server';
  lazyLoading?: boolean;
  pageSize?: number;
  searchDebounceMs?: number;
  showAllNamesInOptions?: boolean;
  /** Focus the input when it mounts (grid cells that open in edit mode). */
  autoFocus?: boolean;
  /** D365 hover/focus card for the referenced master record (a registered entity). */
  previewEntity?: string;
  /**
   * Grid cells: fields listed in the record preview card shown when the value is
   * focused (D365). Defaults to code, name and description.
   */
  previewFields?: { field: string; label: string }[];
  multiple?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  error?: boolean;
  helperText?: string;
  loading?: boolean;
  placeholder?: string;
  fullWidth?: boolean;
  /** Use a shorter, tighter control when the lookup is embedded in a data-grid cell. */
  compact?: boolean;
  control?: Control<TFieldValues>;
  displayMode?: 'dialog' | 'select';
  variant?: 'standard' | 'outlined';
}

export interface LookupDialogProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  options: LookupOption[];
  selectedId?: string | number | (string | number)[];
  onSelect: (option: LookupOption) => void;
  loading?: boolean;
  loadingMore?: boolean;
  multiple?: boolean;
  searchable?: boolean;
  sideMode?: 'client' | 'server';
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  lazyLoading?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
}
