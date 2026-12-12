import { WORKFLOW_ROUTE_PATHS } from '@modules/workflow/routes/workflowRoutePaths';
import { ACCOUNTS_RECEIVABLE_ROUTE_PATHS } from '@modules/finance/accounts-receivable/routes/accountsReceivableRoutePaths';
import { ADMINISTRATION_ROUTE_PATHS } from '@modules/administration/routes/administrationRoutePaths';
import { INVENTORY_ROUTE_PATHS } from '@modules/finance/inventory/routes/inventoryRoutePaths';
import { PRODUCT_INFORMATION_ROUTE_PATHS } from '@modules/finance/product-information/routes/productInformationRoutePaths';
import { FOUNDATION_ROUTE_PATHS } from '@modules/finance/foundation/routes/foundationRoutePaths';
import { TAX_ROUTE_PATHS } from '@modules/finance/tax/routes/taxRoutePaths';
import { GENERAL_LEDGER_ROUTE_PATHS } from '@modules/finance/general-ledger/routes/generalLedgerRoutePaths';
import { ORGANIZATION_ROUTE_PATHS } from '@modules/organization/routes/organizationRoutePaths';
import { CREDIT_LIMIT_ROUTE_PATHS } from '@modules/finance/credit-limit-management/creditLimitRoutePaths';

export const ROUTE_PATHS = {
  ROOT: '/',
  HOME: '/',
  LOGIN: '/login',
  DASHBOARD: '/dashboard',
  DOCU_VIEW: '/documents/docu-view',
  PROCESS_BUILDER: WORKFLOW_ROUTE_PATHS.PROCESS_BUILDER,
  PROCESS_BUILDER_NEW: WORKFLOW_ROUTE_PATHS.PROCESS_BUILDER_NEW,
  processBuilder: WORKFLOW_ROUTE_PATHS.processBuilder,

  ACCOUNTS_RECEIVABLE: ACCOUNTS_RECEIVABLE_ROUTE_PATHS,

  FOUNDATION: FOUNDATION_ROUTE_PATHS,
  TAX: TAX_ROUTE_PATHS,

  GENERAL_LEDGER: GENERAL_LEDGER_ROUTE_PATHS,

  CREDIT_LIMIT: CREDIT_LIMIT_ROUTE_PATHS,

  INVENTORY: INVENTORY_ROUTE_PATHS,

  PRODUCT_INFORMATION: PRODUCT_INFORMATION_ROUTE_PATHS,

  WORKFLOW: WORKFLOW_ROUTE_PATHS,

  ORGANIZATION_ADMINISTRATION: ORGANIZATION_ROUTE_PATHS,

  SYSTEM_ADMINISTRATION: ADMINISTRATION_ROUTE_PATHS,

  ACCESS_DENIED: '/access-denied',
  NOT_FOUND: '/not-found',
} as const;
