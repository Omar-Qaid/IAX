import { enterpriseUiTokens } from '@shared/constants/enterpriseUiTokens';

/** Shared enterprise setup-page layout defaults. */
export const ENTERPRISE_LIST_DETAILS_DEFAULTS = {
  listWidth: enterpriseUiTokens.listWidth,
  listResizable: true,
  listInitiallyVisible: false,
  detailEndPadding: 8,
  /** Vertical gap, in theme spacing units, between the record header (Name/Description) and the first section. */
  recordHeaderSectionGap: 2,
  /** Horizontal gap, in px, between the record list and the details (it holds the resize handle). */
  listDetailsPaneGap: 22,
} as const;
