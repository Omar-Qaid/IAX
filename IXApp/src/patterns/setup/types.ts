import type { ReactNode } from 'react';

export type SetupValue = string | number | boolean;
export type SetupValues = Record<string, SetupValue>;

export interface SetupNavigationItem {
  id: string;
  label: string;
  /** Heading shown above a tab's FastTabs, as D365 parameter forms do. */
  description?: string;
}

export interface SetupFieldOption {
  value: string;
  label: string;
}

export interface SetupFieldConfig {
  masterRoute?: string;
  previewEntity?: string;
  name: string;
  label: string;
  type: 'boolean' | 'select' | 'number' | 'text';
  options?: SetupFieldOption[];
  disabled?: boolean;
  min?: number;
  max?: number;
  width?: number;
  /**
   * D365 parameter FastTabs lay fields out in columns, each headed by an upper-case group caption.
   * Fields sharing `column` stack in one column; `group` starts a caption above the field.
   */
  column?: string;
  group?: string;
}

export interface SetupSectionConfig {
  id: string;
  title: string;
  fields: SetupFieldConfig[];
  defaultExpanded?: boolean;
  /**
   * Navigation item (tab) that holds this FastTab. When any section names a tab, the navigation
   * switches tabs and shows only that tab's FastTabs; otherwise it scrolls to one section each.
   */
  tab?: string;
  /** Short text shown inside the FastTab, e.g. why its settings are read-only. */
  note?: string;
}

export interface SetupPageProps {
  title: string;
  viewLabel: string;
  navigationItems: SetupNavigationItem[];
  sections: SetupSectionConfig[];
  initialValues: SetupValues;
  saveLabel: string;
  optionsLabel: string;
  yesLabel: string;
  noLabel: string;
  savedMessage?: string;
  headerContent?: ReactNode;
  readOnly?: boolean;
  /** Shown for a tab that has no FastTabs yet. */
  emptyTabMessage?: string;
  /** Tab open on arrival when it is not the first, as D365 opens some parameter forms. */
  initialTab?: string;
  onSave?: (values: SetupValues) => void | Promise<void>;
}
