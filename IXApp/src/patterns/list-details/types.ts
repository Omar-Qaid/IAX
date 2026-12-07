import type { ReactNode } from 'react';
import type { PageBreadcrumbConfig } from '@shared/services/pageBreadcrumbStore';
import type { ColumnDef } from '@shared/components/data-grid/types';
import type { RelatedInformationSection } from '@shared/components/page/RelatedInformationPanel';
import type { ActionPaneRibbonGroup } from '@shared/components/action-pane/ActionPaneRibbon';

export type DetailValue = string | number | boolean;
export type DetailValues = Record<string, DetailValue>;

export interface DetailFieldOption {
  value: string;
  label: string;
}
export interface DetailFieldConfig {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'boolean' | 'select' | 'display';
  /**
   * How a boolean is presented. D365 uses a checkbox for a flag that reads as a
   * statement ("Suspended") and a switch for one that reads as a setting.
   * Defaults to a switch.
   */
  booleanVariant?: 'switch' | 'checkbox';
  options?: DetailFieldOption[];
  masterRoute?: string;
  /** Registered record-preview entity, for masters without a master route. */
  previewEntity?: string;
  disabled?: boolean;
  width?: number | string;
  column?: number | string;
  row?: number | string;
  multiline?: boolean;
  rows?: number;
  sectionTitle?: string;
  linkStyle?: boolean;
  /** Text shown by a custom lookup while the form is in view mode. */
  formatValue?: (value: DetailValue | undefined) => string;
  render?: (context: {
    value: DetailValue | undefined;
    editing: boolean;
    disabled: boolean;
    onChange: (value: DetailValue) => void;
  }) => ReactNode;
  renderOwnLabel?: boolean;
}
export interface DetailFieldGroup {
  id: string;
  title?: string;
  /** Section tab this group belongs to; a group without one shows on every tab. */
  tab?: string;
  fields: DetailFieldConfig[];
  columns?: number;
  column?: string | number;
  width?: number | string;
}
/** A command on a section's own strip, as D365 places above a section's fields. */
export interface DetailSectionCommand {
  id: string;
  label: string;
  icon?: ReactNode;
  onClick?: () => void;
  /** Entries of a split command; a command with items opens a menu. */
  items?: Array<{ id: string; label: string; onClick?: () => void; disabled?: boolean }>;
  disabled?: boolean;
  /** Hover text; a command with no handler explains itself when none is given. */
  tooltip?: string;
}

/** One sub-tab of a section, as D365 splits a section's fields into tabbed panels. */
export interface DetailSectionTab {
  id: string;
  label: string;
  disabled?: boolean;
}

export interface DetailSectionConfig {
  /** Omit for sections shared by both document views. */
  tab?: string;
  /** Document pages may own Save/Cancel and override custom field presentation. */
  editing?: boolean;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  id: string;
  title: string;
  groups?: DetailFieldGroup[];
  content?: ReactNode;
  link?: ReactNode;
  /** Commands shown directly under the section heading. */
  commands?: DetailSectionCommand[];
  /**
   * Sub-tabs under the section heading. Groups carrying a matching `tab` show on
   * that tab; groups without one show on every tab. The section keeps its own
   * selection unless `activeTabId` is given, which makes it controlled.
   */
  tabs?: DetailSectionTab[];
  activeTabId?: string;
  onTabChange?: (tabId: string) => void;
  defaultExpanded?: boolean;
  columns?: number;
  gridTemplateColumns?: string;
  columnGap?: number | string;
  minHeight?: number;
  detailsPadding?: number | string;
  visualVariant?: 'default' | 'legalEntity';
  hideHeader?: boolean;
  /** Compact values at the trailing edge of the section heading. */
  summaryItems?: Array<{ id: string; label: string; value?: ReactNode; accent?: boolean }>;
}

export interface ListDetailRecord {
  id: string;
}

export interface ListDetailsNavigationContext<T extends ListDetailRecord> {
  records: T[];
  visibleRecords: T[];
  selectedId: string | null;
  editing: boolean;
  loading: boolean;
  query: string;
  filterVisible: boolean;
  filterLabel: string;
  onQueryChange: (query: string) => void;
  onSelect: (record: T) => void;
}

export interface ListDetailsCommand<T extends ListDetailRecord = ListDetailRecord> {
  id: string;
  label: string;
  menuLabel?: string;
  disabled?: boolean;
  requiresSelection?: boolean;
  onClick?: (record: T | null) => void;
  /**
   * Renders the command as an action-pane ribbon trigger instead of a plain button, the way
   * D365 expands a tab into grouped actions. Ignored when `menuLabel` puts it in a dropdown.
   */
  groups?: readonly ActionPaneRibbonGroup[];
  /** localStorage key that remembers whether this command's ribbon is pinned open. */
  ribbonPersistenceKey?: string;
}

export interface ListDetailsHeaderField<T> extends Omit<DetailFieldConfig, 'name'> {
  id: string;
  /** Protect persisted natural keys while allowing entry on new records. */
  disabledWhen?: (record: T) => boolean;
  getValue: (record: T) => DetailValue;
  /** Optional read-only text; editing always uses getValue and setValue. */
  getDisplayValue?: (record: T) => DetailValue;
  setValue: (record: T, value: DetailValue) => T;
}

export interface EnterpriseListDetailsConfig<T extends ListDetailRecord> {
  breadcrumb?: PageBreadcrumbConfig | false;
  /** Keep the parent stable while its nested editor has unsaved changes. */
  interactionLocked?: boolean;
  /** Shows records as a selectable reference list without record-level CRUD actions. */
  readOnly?: boolean;
  /** A page for one setup record (e.g. the company's ledger): edit only, no New or Delete. */
  singleRecord?: boolean;
  /** Uses a page-specific editor when a field pencil is clicked. */
  onFieldEdit?: (fieldName: string) => void;
  canEditField?: (fieldName: string) => boolean;
  canEditRecord?: (record: T) => boolean;
  initialSelectedId?: string;
  initialMode?: 'view' | 'edit' | 'new';
  onCancel?: () => void;
  detailHeader?: ReactNode;
  detailNotice?: ReactNode;
  /** Small description above the record title. */
  subtitle?: string;
  /**
   * D365 details form title ("C-0000001 : Name"). When set, the page title moves to the caption
   * above it, beside the view name ("All customers | Standard view").
   */
  recordTitle?: (record: T) => string;
  status?: ReactNode | ((record: T) => ReactNode);
  onSearch?: () => void;
  backCommand?: { onClick: () => void };
  dataSource: ListDetailsDataSource<T>;
  createRecord: () => T;
  getPrimaryText: (record: T) => string;
  getSecondaryText?: (record: T) => string;
  getProgress?: (record: T) => number;
  progressLabel?: string;
  /** Initial value shown in the list Filter input. End users can edit or clear it. */
  initialQuery?: string;
  /** Stable per-page key used to remember the list search text across navigation and reloads. */
  filterStorageKey?: string;
  matchesSearch?: (record: T, query: string) => boolean;
  /** Replaces the standard record list while retaining the page controller and responsive layout. */
  renderListPane?: (context: ListDetailsNavigationContext<T>) => ReactNode;
  getValues: (record: T) => DetailValues;
  setValues: (record: T, values: DetailValues) => T;
  headerFields: ListDetailsHeaderField<T>[];
  sections:
    | DetailSectionConfig[]
    | ((context: {
        record: T;
        editing: boolean;
        onRecordChange: (record: T) => void;
      }) => DetailSectionConfig[]);
  viewLabel?: string;
  filterLabel?: string;
  informationLabel?: string;
  yesLabel?: string;
  noLabel?: string;
  crud?: Partial<{
    editLabel: string;
    newLabel: string;
    deleteLabel: string;
    saveLabel: string;
    cancelLabel: string;
  }>;
  commands?: ListDetailsCommand<T>[] | ((record: T | null) => ListDetailsCommand<T>[]);
  onSelectionChange?: (record: T | null) => void;
  recordTableName?: string;
  getAuditRecordId?: (record: T) => string | number;
  actionPaneAfterListContent?: ReactNode;
  actionPaneEndContent?: ReactNode;
  actionPaneExpandedContent?: ReactNode;
  onActionPaneClickAway?: () => void;
  showOptionsMenu?: boolean;
  attachments?: { refTableId: number; getRefRecId?: (record: T) => number };
  showAttachmentAction?: boolean;
  utilities?: Partial<{
    personalizeLabel: string;
    guideLabel: string;
    notificationsLabel: string;
    refreshLabel: string;
    openWindowLabel: string;
    notificationCount: number;
  }>;
  presentation?: {
    mode: 'list' | 'grid';
    detailEndPadding?: number;
    columns?: ColumnDef<T>[];
    storageKey?: string;
    listWidth?: number;
    listMinWidth?: number;
    listMaxWidth?: number;
    listResizable?: boolean;
    listWidthStorageKey?: string;
    headerContent?: ReactNode;
    headerMaxWidth?: number;
    recordHeaderMinHeight?: number;
    masterRowHeight?: number;
    masterHeaderHeight?: number;
    fullscreenCanvas?: boolean;
    compactRecordHeader?: boolean;
    listInitiallyVisible?: boolean;
    /** Matches the Customer form's external-label edit controls for custom section content. */
    listVisibilityStorageKey?: string;
    recordListBatchSize?: number;
  };
  permissions?: { view?: string; create?: string; edit?: string; delete?: string };
  validate?: (record: T) => Record<string, string> | Promise<Record<string, string>>;
  /** Commits nested editors and returns the final record before validation and persistence. */
  prepareSave?: (record: T) => T | Promise<T>;
  validationTitle?: string;
  showInformation?: boolean;
  advancedFilter?: {
    title?: string;
    addLabel?: string;
    fieldLabel: string;
    operatorLabel?: string;
    applyLabel?: string;
    resetLabel?: string;
    matches: (record: T, value: string) => boolean;
    getValue?: (record: T) => unknown;
    fields?: Array<{ id: string; label: string; getValue: (record: T) => unknown }>;
  };
  relatedInformation?: {
    title?: string;
    sections: (record: T | null) => RelatedInformationSection[];
  };
  /**
   * Record-at-a-time navigation under the list, which D365 offers on a details
   * form. With no handlers it steps the selection through the visible records,
   * which is what nearly every page wants; a feature that pages its own data
   * source supplies its own instead.
   */
  listPager?: {
    onPrevious?: () => void;
    onNext?: () => void;
    previousDisabled?: boolean;
    nextDisabled?: boolean;
    previousLabel?: string;
    nextLabel?: string;
  };
  advancedFilterOpenOnLoad?: boolean;
  informationOpenOnLoad?: boolean;
  /** Runtime behavior (automatic/manual/blocked) is loaded from SysNumberSequences. */
  numberSequence?: {
    key: string;
    field: keyof T;
  };
}

export type ListDetailsDataSource<T extends ListDetailRecord> =
  | { type: 'static'; records: T[] }
  | {
      type: 'controlled';
      records: T[];
      onRecordsChange: (records: T[]) => void;
      loading?: boolean;
      error?: string | null;
      refresh?: () => void | Promise<void>;
    }
  | {
      type: 'remote';
      key: string;
      load: (signal: AbortSignal) => Promise<T[]>;
      /** A create operation may persist one record or a batch created from one editor action. */
      create: (record: T) => Promise<T | T[]>;
      update: (record: T) => Promise<T>;
      delete?: (record: T) => Promise<void>;
      initialRecords?: T[];
      /** Optional polling interval for records whose server-calculated values change while open. */
      refreshIntervalMs?: number;
    };
