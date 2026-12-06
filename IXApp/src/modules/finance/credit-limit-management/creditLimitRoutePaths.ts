/** Credit limit management module (D365 basic customer credit limit). */
export const CREDIT_LIMIT_ROUTE_PATHS = {
  ROOT: '/credit-limit-management',
  HOLDS: '/credit-limit-management/holds',
  ADJUSTMENTS: '/credit-limit-management/adjustments',
  ADJUSTMENT_LINES: '/credit-limit-management/adjustments/:journalId/lines',
  GROUPS: '/credit-limit-management/setup/groups',
  REASONS: '/credit-limit-management/setup/reasons',
  PARAMETERS: '/credit-limit-management/parameters',
} as const;
