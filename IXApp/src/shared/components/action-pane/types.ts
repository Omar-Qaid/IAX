import type { ReactNode } from 'react';

/** The mode a page is in; an action can restrict itself to some of them. */
export type PageMode = 'view' | 'create' | 'edit' | 'copy' | 'readonly' | 'process';

export type ActionGroupType = 'New' | 'Maintain' | 'Process' | 'Inquiries' | 'Print' | 'Options';

export interface ActionDefinition {
  id: string;
  label: string;
  icon?: ReactNode;
  onClick?: () => void;
  group?: ActionGroupType;
  order?: number;
  hidden?: boolean;
  disabled?: boolean;
  loading?: boolean;
  permission?: string;
  requiresSelection?: boolean;
  allowedPageModes?: PageMode[];
  tooltip?: string;
  keyboardShortcut?: string;
}
