import { ROUTE_PATHS } from '@app/routes/routePaths';
import { getPageDefinition, getRoutePermission } from '@app/routes/pageRegistry';
import { PERMISSIONS, type PermissionCode } from '@core/permissions/permissions';

export interface ModuleNavLink {
  label: string;
  path?: string;
  icon?: string;
  expandable?: boolean;
  permission?: PermissionCode;
}

export interface ModuleNavSection {
  id: string;
  title: string;
  links: ModuleNavLink[];
  bordered?: boolean;
}

export interface ModuleNavConfig {
  moduleId: string;
  label: string;
  icon: string;
  defaultPath: string;
  matchPath: string;
  sections: ModuleNavSection[];
}

export const MODULE_NAV_CONFIGS: Record<string, ModuleNavConfig> = {
  'mod-AccountsReceivable': {
    moduleId: 'mod-AccountsReceivable',
    label: 'nav.accountsReceivable',
    icon: 'receipt',
    defaultPath: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMERS,
    matchPath: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.ROOT,
    sections: [
      {
        id: 'customers',
        title: 'nav.customers',
        links: [
          {
            label: 'nav.allCustomers',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMERS,
            permission: PERMISSIONS.CUSTOMER_VIEW,
          },
          {
            label: 'nav.customerGroups',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMER_GROUPS,
            permission: PERMISSIONS.CUSTOMER_GROUP_VIEW,
          },
        ],
      },
      {
        id: 'orders',
        title: 'nav.orders',
        links: [
          {
            label: 'nav.salesOrders',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.SALES_ORDERS,
            permission: PERMISSIONS.SALES_ORDER_VIEW,
          },
          // Pending page: all return orders (CustReturnOrder list).
          {
            label: 'nav.returnOrders',
            permission: PERMISSIONS.SALES_ORDER_VIEW,
          },
          {
            label: 'nav.backorderLines',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.BACKORDER_LINES,
            permission: PERMISSIONS.SALES_ORDER_VIEW,
          },
        ],
      },
      {
        id: 'invoices',
        title: 'nav.invoices',
        links: [
          {
            label: 'nav.freeTextInvoices',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.FREE_TEXT_INVOICES,
            permission: PERMISSIONS.FREE_TEXT_INVOICE_VIEW,
          },
          {
            label: 'custOpenInvoices.title',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUST_OPEN_INVOICES,
            permission: PERMISSIONS.SALES_ORDER_VIEW,
          },
        ],
      },
      {
        id: 'payments',
        title: 'nav.payments',
        links: [
          {
            label: 'nav.customerPaymentJournal',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.LEDGER_JOURNAL_LIST_CUST_PAYM,
            permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
          },
          {
            label: 'nav.reimbursement',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMER_REIMBURSEMENT,
            permission: PERMISSIONS.CUSTOMER_PAYMENT_VIEW,
          },
        ],
      },
      {
        id: 'inquiries',
        title: 'nav.inquiriesAndReports',
        links: [
          {
            label: 'custInvoiceJournal.title',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUST_INVOICE_JOURNAL,
            permission: PERMISSIONS.SALES_ORDER_VIEW,
          },
        ],
      },
      {
        id: 'setup',
        title: 'nav.setup',
        links: [
          {
            label: 'nav.customerParameters',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMER_PARAMETERS,
            permission: PERMISSIONS.CUSTOMER_VIEW,
          },
          {
            label: 'nav.customerPostingProfiles',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMER_POSTING_PROFILES,
            permission: PERMISSIONS.CUSTOMER_POSTING_PROFILE_VIEW,
          },
          {
            label: 'nav.customerReasons',
            path: ROUTE_PATHS.GENERAL_LEDGER.CUSTOMER_REASONS,
            permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
          },
          {
            label: 'nav.customerChargesGroups',
            path: ROUTE_PATHS.FOUNDATION.CUSTOMER_CHARGES_GROUPS,
            permission: PERMISSIONS.MARKUP_TABLE_VIEW,
          },
        ],
      },
      {
        id: 'payments-setup',
        title: 'nav.paymentsSetup',
        links: [
          {
            label: 'nav.customerPaymentTerms',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMER_PAYMENT_TERMS,
            permission: PERMISSIONS.PAYMENT_TERM_VIEW,
          },
          {
            label: 'nav.customerPaymentMethods',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMER_PAYMENT_METHODS,
            permission: PERMISSIONS.PAYMENT_METHOD_VIEW,
          },
          {
            label: 'nav.cashDiscounts',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CASH_DISCOUNTS,
            permission: PERMISSIONS.PAYMENT_TERM_VIEW,
          },
          {
            label: 'nav.paymentSchedules',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.PAYMENT_SCHEDULES,
            permission: PERMISSIONS.PAYMENT_SCHEDULE_VIEW,
          },
          {
            label: 'nav.paymentDays',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.PAYMENT_DAYS,
            permission: PERMISSIONS.PAYMENT_TERM_VIEW,
          },
        ],
      },
      {
        id: 'price-discount',
        title: 'nav.priceAndDiscount',
        links: [
          {
            label: 'nav.tradeAgreementJournals',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.TRADE_AGREEMENT_JOURNALS,
            permission: PERMISSIONS.TRADE_AGREEMENT_JOURNAL_VIEW,
          },
          {
            label: 'nav.priceDiscountGroups',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.PRICE_DISCOUNT_GROUPS,
            permission: PERMISSIONS.PRICE_DISCOUNT_GROUP_VIEW,
          },
          {
            label: 'nav.tradeAgreementJournalNames',
            path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.TRADE_AGREEMENT_JOURNAL_NAMES,
            permission: PERMISSIONS.TRADE_AGREEMENT_JOURNAL_NAME_VIEW,
          },
        ],
      },
    ],
  },
  'mod-AccountsPayable': {
    moduleId: 'mod-AccountsPayable',
    label: 'nav.accountsPayable',
    icon: 'receipt',
    defaultPath: ROUTE_PATHS.GENERAL_LEDGER.LEDGER_JOURNAL_LIST_VEND_PAYM,
    matchPath: '/accounts-payable',
    sections: [
      {
        id: 'vendors',
        title: 'nav.vendors',
        links: [
          // Pending page: all vendors (VendTable list).
          {
            label: 'nav.allVendors',
          },
          // Pending page: vendor groups (VendGroup).
          {
            label: 'nav.vendorGroups',
          },
        ],
      },
      {
        id: 'purchase-orders',
        title: 'nav.purchaseOrders',
        links: [
          // Pending page: all purchase orders (PurchTable list, receipts and returns).
          {
            label: 'nav.purchaseOrdersAll',
          },
          // Pending page: purchase orders received but not invoiced.
          {
            label: 'nav.purchaseOrdersReceivedNotInvoiced',
          },
        ],
      },
      {
        id: 'invoices',
        title: 'nav.invoices',
        links: [
          // Pending page: pending vendor invoices (VendInvoiceInfoTable).
          {
            label: 'nav.pendingVendorInvoices',
          },
          // Pending page: open vendor invoices (VendTrans with an open balance).
          {
            label: 'nav.openVendorInvoices',
          },
          // Pending page: vendor invoice journal (VendInvoiceJour).
          {
            label: 'nav.vendorInvoiceJournal',
          },
        ],
      },
      {
        id: 'payments',
        title: 'nav.payments',
        links: [
          {
            label: 'nav.vendorPaymentJournal',
            path: ROUTE_PATHS.GENERAL_LEDGER.LEDGER_JOURNAL_LIST_VEND_PAYM,
            permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
          },
        ],
      },
      {
        id: 'setup',
        title: 'nav.setup',
        links: [
          {
            label: 'nav.vendorParameters',
            path: ROUTE_PATHS.GENERAL_LEDGER.VENDOR_PARAMETERS,
            permission: PERMISSIONS.VENDOR_PARAMETERS_VIEW,
          },
          // Pending page: vendor posting profiles (VendLedgerAccounts).
          {
            label: 'nav.vendorPostingProfiles',
          },
          // Pending page: aging period definitions (CustVendAgingPeriod).
          {
            label: 'nav.agingPeriodDefinitions',
          },
          {
            label: 'nav.vendorReasons',
            path: ROUTE_PATHS.GENERAL_LEDGER.VENDOR_REASONS,
            permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
          },
          {
            label: 'nav.vendorChargesGroups',
            path: ROUTE_PATHS.FOUNDATION.VENDOR_CHARGES_GROUPS,
            permission: PERMISSIONS.MARKUP_TABLE_VIEW,
          },
        ],
      },
      {
        id: 'payments-setup',
        title: 'nav.paymentsSetup',
        links: [
          {
            label: 'nav.customerPaymentTerms',
            path: ROUTE_PATHS.FOUNDATION.PAYMENT_TERMS,
            permission: PERMISSIONS.PAYMENT_TERM_VIEW,
          },
          {
            label: 'nav.vendorPaymentMethods',
            path: ROUTE_PATHS.GENERAL_LEDGER.VENDOR_PAYMENT_METHODS,
            permission: PERMISSIONS.VENDOR_PAYMENT_METHOD_VIEW,
          },
        ],
      },
    ],
  },
  'mod-CreditLimitManagement': {
    moduleId: 'mod-CreditLimitManagement',
    label: 'nav.creditAndCollections',
    icon: 'receipt',
    defaultPath: ROUTE_PATHS.CREDIT_LIMIT.HOLDS,
    matchPath: ROUTE_PATHS.CREDIT_LIMIT.ROOT,
    sections: [
      {
        id: 'credit-management',
        title: 'nav.creditManagement',
        links: [
          {
            label: 'creditCollections.holds',
            path: ROUTE_PATHS.CREDIT_LIMIT.HOLDS,
            permission: PERMISSIONS.CUSTOMER_PARAMETERS_VIEW,
          },
          {
            label: 'creditCollections.adjustments',
            path: ROUTE_PATHS.CREDIT_LIMIT.ADJUSTMENTS,
            permission: PERMISSIONS.CUSTOMER_PARAMETERS_VIEW,
          },
        ],
      },
      {
        id: 'setup',
        title: 'nav.setup',
        links: [
          {
            label: 'creditCollections.parameters',
            path: ROUTE_PATHS.CREDIT_LIMIT.PARAMETERS,
            permission: PERMISSIONS.CUSTOMER_PARAMETERS_VIEW,
          },
          {
            label: 'creditCollections.groups',
            path: ROUTE_PATHS.CREDIT_LIMIT.GROUPS,
            permission: PERMISSIONS.CUSTOMER_PARAMETERS_VIEW,
          },
          {
            label: 'creditCollections.reasons',
            path: ROUTE_PATHS.CREDIT_LIMIT.REASONS,
            permission: PERMISSIONS.CUSTOMER_PARAMETERS_VIEW,
          },
        ],
      },
    ],
  },
  'mod-GeneralLedger': {
    moduleId: 'mod-GeneralLedger',
    label: 'nav.generalLedger',
    icon: 'ledger',
    defaultPath: ROUTE_PATHS.FOUNDATION.CURRENCIES,
    matchPath: ROUTE_PATHS.FOUNDATION.ROOT,
    sections: [
      {
        id: 'journals',
        title: 'nav.journalEntries',
        links: [
          {
            label: 'nav.generalJournals',
            path: ROUTE_PATHS.GENERAL_LEDGER.LEDGER_JOURNAL_LIST_DAILY,
            permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
          },
        ],
      },
      {
        id: 'inquiries',
        title: 'nav.inquiriesAndReports',
        links: [
          {
            label: 'ledgerTransVoucher.title',
            path: ROUTE_PATHS.GENERAL_LEDGER.VOUCHER_TRANSACTIONS,
            permission: PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW,
          },
          {
            label: 'nav.trialBalance',
            path: ROUTE_PATHS.GENERAL_LEDGER.TRIAL_BALANCE,
            permission: PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW,
          },
        ],
      },
      {
        id: 'chart-of-accounts',
        title: 'nav.chartOfAccounts',
        links: [
          {
            label: 'nav.mainAccounts',
            path: ROUTE_PATHS.GENERAL_LEDGER.MAIN_ACCOUNTS,
            permission: PERMISSIONS.MAIN_ACCOUNT_VIEW,
          },
          {
            label: 'nav.chartsOfAccounts',
            path: ROUTE_PATHS.GENERAL_LEDGER.CHARTS_OF_ACCOUNTS,
            permission: PERMISSIONS.MAIN_ACCOUNT_VIEW,
          },
          {
            label: 'nav.mainAccountCategories',
            path: ROUTE_PATHS.GENERAL_LEDGER.MAIN_ACCOUNT_CATEGORIES,
            permission: PERMISSIONS.MAIN_ACCOUNT_VIEW,
          },
          {
            label: 'nav.financialDimensions',
            path: ROUTE_PATHS.GENERAL_LEDGER.FINANCIAL_DIMENSIONS,
            permission: PERMISSIONS.DIMENSION_VIEW,
          },
          {
            label: 'nav.financialDimensionSets',
            path: ROUTE_PATHS.GENERAL_LEDGER.FINANCIAL_DIMENSION_SETS,
            permission: PERMISSIONS.DIMENSION_VIEW,
          },
          {
            label: 'nav.accountStructures',
            path: ROUTE_PATHS.GENERAL_LEDGER.ACCOUNT_STRUCTURES,
            permission: PERMISSIONS.DIMENSION_VIEW,
          },
        ],
      },
      {
        id: 'calendars',
        title: 'nav.calendars',
        links: [
          {
            label: 'nav.fiscalCalendars',
            path: ROUTE_PATHS.GENERAL_LEDGER.FISCAL_CALENDARS,
            permission: PERMISSIONS.FISCAL_CALENDAR_VIEW,
          },
          {
            label: 'nav.ledgerCalendars',
            path: ROUTE_PATHS.GENERAL_LEDGER.LEDGER_CALENDARS,
            permission: PERMISSIONS.FISCAL_CALENDAR_VIEW,
          },
        ],
      },
      {
        id: 'period-close',
        title: 'nav.periodClose',
        links: [
          {
            label: 'nav.yearEndClose',
            path: ROUTE_PATHS.GENERAL_LEDGER.YEAR_END_CLOSE,
            permission: PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW,
          },
        ],
      },
      {
        id: 'ledger-setup',
        title: 'nav.ledgerSetup',
        links: [
          {
            label: 'nav.ledger',
            path: ROUTE_PATHS.GENERAL_LEDGER.LEDGER,
            permission: PERMISSIONS.LEDGER_VIEW,
          },
          {
            label: 'nav.ledgerParameters',
            path: ROUTE_PATHS.GENERAL_LEDGER.LEDGER_PARAMETERS,
            permission: PERMISSIONS.LEDGER_PARAMETERS_VIEW,
          },
          // Pending page: year-end close template setup (LedgerFiscalYearCloseTemplate).
          {
            label: 'nav.yearEndCloseTemplate',
            permission: PERMISSIONS.LEDGER_PARAMETERS_VIEW,
          },
          {
            label: 'nav.currencyRevaluationAccounts',
            path: ROUTE_PATHS.GENERAL_LEDGER.CURRENCY_REVALUATION_ACCOUNTS,
            permission: PERMISSIONS.LEDGER_VIEW,
          },
          {
            label: 'nav.foreignCurrencyRevaluation',
            path: ROUTE_PATHS.GENERAL_LEDGER.FOREIGN_CURRENCY_REVALUATION,
            permission: PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW,
          },
        ],
      },
      {
        id: 'journal-setup',
        title: 'nav.journalSetup',
        links: [
          {
            label: 'ledgerJournalSetup.title',
            path: ROUTE_PATHS.GENERAL_LEDGER.LEDGER_JOURNAL_SETUP,
            permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
          },
        ],
      },
      {
        id: 'posting-setup',
        title: 'nav.postingSetup',
        links: [
          // Pending page: accounts for automatic transactions (LedgerPostingAccounts).
          {
            label: 'nav.accountsForAutomaticTransactions',
            permission: PERMISSIONS.LEDGER_VIEW,
          },
        ],
      },
      {
        id: 'currencies',
        title: 'nav.currencies',
        links: [
          {
            label: 'nav.currencies',
            path: ROUTE_PATHS.FOUNDATION.CURRENCIES,
            permission: PERMISSIONS.CURRENCY_VIEW,
          },
          {
            label: 'nav.exchangeRateTypes',
            path: ROUTE_PATHS.FOUNDATION.EXCHANGE_RATE_TYPES,
            permission: PERMISSIONS.CURRENCY_VIEW,
          },
          {
            label: 'nav.exchangeRates',
            path: ROUTE_PATHS.FOUNDATION.EXCHANGE_RATES,
            permission: PERMISSIONS.CURRENCY_VIEW,
          },
        ],
      },
      {
        id: 'setup',
        title: 'nav.setup',
        links: [
          {
            label: 'nav.financialReasons',
            path: ROUTE_PATHS.GENERAL_LEDGER.FINANCIAL_REASONS,
            permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
          },
          {
            label: 'nav.ledgerReasons',
            path: ROUTE_PATHS.GENERAL_LEDGER.LEDGER_REASONS,
            permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
          },
          {
            label: 'nav.chargesCodes',
            path: ROUTE_PATHS.FOUNDATION.CHARGES_CODES,
            permission: PERMISSIONS.MARKUP_TABLE_VIEW,
          },
          {
            label: 'nav.customerPaymentTerms',
            path: ROUTE_PATHS.FOUNDATION.PAYMENT_TERMS,
            permission: PERMISSIONS.PAYMENT_TERM_VIEW,
          },
          {
            label: 'nav.cashDiscounts',
            path: ROUTE_PATHS.FOUNDATION.CASH_DISCOUNTS,
            permission: PERMISSIONS.PAYMENT_TERM_VIEW,
          },
          {
            label: 'nav.paymentSchedules',
            path: ROUTE_PATHS.FOUNDATION.PAYMENT_SCHEDULES,
            permission: PERMISSIONS.PAYMENT_SCHEDULE_VIEW,
          },
          {
            label: 'nav.paymentDays',
            path: ROUTE_PATHS.FOUNDATION.PAYMENT_DAYS,
            permission: PERMISSIONS.PAYMENT_TERM_VIEW,
          },
        ],
      },
    ],
  },
  'mod-Tax': {
    moduleId: 'mod-Tax',
    label: 'nav.tax',
    icon: 'receipt',
    defaultPath: ROUTE_PATHS.TAX.TAX_CODES,
    matchPath: ROUTE_PATHS.TAX.ROOT,
    sections: [
      {
        id: 'setup',
        title: 'nav.setup',
        links: [
          {
            label: 'nav.taxParameters',
            path: ROUTE_PATHS.TAX.TAX_PARAMETERS,
            permission: PERMISSIONS.TAX_GROUP_VIEW,
          },
          {
            label: 'nav.salesTaxAuthorities',
            path: ROUTE_PATHS.TAX.TAX_AUTHORITIES,
            permission: PERMISSIONS.TAX_AUTHORITY_VIEW,
          },
          {
            label: 'nav.taxLedgerPostingGroups',
            path: ROUTE_PATHS.TAX.TAX_ACCOUNT_GROUPS,
            permission: PERMISSIONS.TAX_ACCOUNT_GROUP_VIEW,
          },
          {
            label: 'nav.salesTaxSettlementPeriods',
            path: ROUTE_PATHS.TAX.TAX_PERIODS,
            permission: PERMISSIONS.TAX_PERIOD_VIEW,
          },
          {
            label: 'nav.salesTaxCodes',
            path: ROUTE_PATHS.TAX.TAX_CODES,
            permission: PERMISSIONS.TAX_CODE_VIEW,
          },
          {
            label: 'nav.salesTaxGroups',
            path: ROUTE_PATHS.TAX.TAX_GROUPS,
            permission: PERMISSIONS.TAX_GROUP_VIEW,
          },
          {
            label: 'nav.itemSalesTaxGroups',
            path: ROUTE_PATHS.TAX.TAX_ITEM_GROUPS,
            permission: PERMISSIONS.TAX_ITEM_GROUP_VIEW,
          },
        ],
      },
    ],
  },
  'mod-ProductInformation': {
    moduleId: 'mod-ProductInformation',
    label: 'nav.productInformationManagement',
    icon: 'inventory',
    defaultPath: ROUTE_PATHS.PRODUCT_INFORMATION.RELEASED_PRODUCTS,
    matchPath: ROUTE_PATHS.PRODUCT_INFORMATION.ROOT,
    sections: [
      {
        id: 'products',
        title: 'nav.products',
        links: [
          {
            label: 'product.title',
            path: ROUTE_PATHS.PRODUCT_INFORMATION.PRODUCTS,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
          {
            label: 'releasedProduct.title',
            path: ROUTE_PATHS.PRODUCT_INFORMATION.RELEASED_PRODUCTS,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
        ],
      },
      {
        id: 'periodic',
        title: 'nav.periodicTasks',
        links: [
          // Pending page: costing versions (standard cost activation and revaluation).
          {
            label: 'nav.costingVersions',
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
        ],
      },
      {
        id: 'setup',
        title: 'nav.setup',
        links: [
          // Pending page: product information management parameters (EcoResParameters).
          {
            label: 'nav.productInformationParameters',
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
        ],
      },
      {
        id: 'dimension-variant-groups',
        title: 'nav.dimensionAndVariantGroups',
        links: [
          {
            label: 'storageDimensionGroup.title',
            path: ROUTE_PATHS.PRODUCT_INFORMATION.STORAGE_DIMENSION_GROUPS,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
          {
            label: 'trackingDimensionGroup.title',
            path: ROUTE_PATHS.PRODUCT_INFORMATION.TRACKING_DIMENSION_GROUPS,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
        ],
      },
    ],
  },
  'mod-Inventory': {
    moduleId: 'mod-Inventory',
    label: 'nav.inventory',
    icon: 'inventory',
    defaultPath: ROUTE_PATHS.INVENTORY.TRANSACTIONS,
    matchPath: ROUTE_PATHS.INVENTORY.ROOT,
    sections: [
      {
        id: 'journal-entries-items',
        title: 'nav.journalEntriesItems',
        links: [
          {
            label: 'nav.inventoryAdjustmentJournals',
            path: ROUTE_PATHS.INVENTORY.ADJUSTMENT_JOURNALS,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
          {
            label: 'inventJournalMovement.title',
            path: ROUTE_PATHS.INVENTORY.MOVEMENT_JOURNALS,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
          {
            label: 'nav.inventoryTransferJournals',
            path: ROUTE_PATHS.INVENTORY.TRANSFER_JOURNALS,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
        ],
      },
      {
        id: 'journal-entries-counting',
        title: 'nav.journalEntriesItemCounting',
        links: [
          {
            label: 'inventJournalCount.title',
            path: ROUTE_PATHS.INVENTORY.COUNTING_JOURNALS,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
        ],
      },
      {
        id: 'outbound-orders',
        title: 'nav.outboundOrders',
        links: [
          {
            label: 'inventTransferOrder.listTitle',
            path: ROUTE_PATHS.INVENTORY.TRANSFER_ORDERS,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
        ],
      },
      {
        id: 'inquiries',
        title: 'nav.inquiriesAndReports',
        links: [
          {
            label: 'inventOnHand.title',
            path: ROUTE_PATHS.INVENTORY.ON_HAND,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
          {
            label: 'nav.inventoryTransactions',
            path: ROUTE_PATHS.INVENTORY.TRANSACTIONS,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
          {
            label: 'inventBatch.title',
            path: ROUTE_PATHS.INVENTORY.BATCHES,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
        ],
      },
      {
        id: 'periodic',
        title: 'nav.periodicTasks',
        links: [
          {
            label: 'inventClosing.title',
            path: ROUTE_PATHS.INVENTORY.CLOSING,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
        ],
      },
      {
        id: 'setup',
        title: 'nav.setup',
        links: [
          {
            label: 'inventParameters.title',
            path: ROUTE_PATHS.INVENTORY.PARAMETERS,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
          {
            label: 'inventJournalName.title',
            path: ROUTE_PATHS.INVENTORY.JOURNAL_NAMES,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
          {
            label: 'inventPosting.title',
            path: ROUTE_PATHS.INVENTORY.POSTING,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
        ],
      },
      {
        id: 'setup-inventory',
        title: 'nav.inventorySetup',
        links: [
          {
            label: 'inventItemGroup.title',
            path: ROUTE_PATHS.INVENTORY.ITEM_GROUPS,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
          {
            label: 'inventModelGroup.title',
            path: ROUTE_PATHS.INVENTORY.MODEL_GROUPS,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
          {
            label: 'unitOfMeasure.title',
            path: ROUTE_PATHS.INVENTORY.UNITS_OF_MEASURE,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
          {
            label: 'nav.itemChargesGroups',
            path: ROUTE_PATHS.INVENTORY.CHARGE_GROUPS,
            permission: PERMISSIONS.MARKUP_TABLE_VIEW,
          },
        ],
      },
      {
        id: 'setup-inventory-breakdown',
        title: 'nav.inventoryBreakdown',
        links: [
          {
            label: 'inventSite.title',
            path: ROUTE_PATHS.INVENTORY.SITES,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
          {
            label: 'inventLocation.title',
            path: ROUTE_PATHS.INVENTORY.WAREHOUSES,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
          {
            label: 'wmsLocation.title',
            path: ROUTE_PATHS.INVENTORY.INVENTORY_LOCATIONS,
            permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
          },
        ],
      },
    ],
  },
  'mod-OrganizationAdministration': {
    moduleId: 'mod-OrganizationAdministration',
    label: 'nav.organizationAdministration',
    icon: 'corporate',
    defaultPath: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.LEGAL_ENTITIES,
    matchPath: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.ROOT,
    sections: [
      {
        id: 'setup',
        title: 'nav.setup',
        links: [
          {
            label: 'nav.legalEntities',
            path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.LEGAL_ENTITIES,
            permission: PERMISSIONS.LEGAL_ENTITY_VIEW,
          },
          {
            label: 'organizationUnits.title',
            path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.ORGANIZATION_UNITS,
            permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
          },
          {
            label: 'organizationStructure.rolesTitle',
            path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.ORGANIZATION_ROLES,
            permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
          },
          {
            label: 'organizationStructure.hierarchiesTitle',
            path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.ORGANIZATION_HIERARCHIES,
            permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
          },
          {
            label: 'hcmPositions.title',
            path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.HCM_POSITIONS,
            permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
          },
          {
            label: 'hcmWorkers.title',
            path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.HCM_WORKERS,
            permission: PERMISSIONS.HCM_WORKER_VIEW,
          },
          {
            label: 'hcmShowrooms.title',
            path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.HCM_SHOWROOMS,
            permission: PERMISSIONS.HCM_SHOWROOM_VIEW,
          },
          {
            label: 'hcmNationalities.title',
            path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.HCM_NATIONALITIES,
            permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
          },
          {
            label: 'hcmOccupations.title',
            path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.HCM_OCCUPATIONS,
            permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
          },
          {
            label: 'hcmDepartments.title',
            path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.HCM_DEPARTMENTS,
            permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
          },
        ],
      },
    ],
  },
  'mod-Workflow': {
    moduleId: 'mod-Workflow',
    label: 'nav.workflow',
    icon: 'workflow',
    defaultPath: ROUTE_PATHS.WORKFLOW.PROCESSES,
    matchPath: ROUTE_PATHS.WORKFLOW.ROOT,
    sections: [
      {
        id: 'requests',
        title: 'nav.requests',
        links: [
          {
            label: 'nav.mail',
            path: ROUTE_PATHS.WORKFLOW.MAIL,
          },
          {
            label: 'nav.requestSubmission',
            path: ROUTE_PATHS.WORKFLOW.REQUEST_SUBMISSION,
          },
        ],
      },
      {
        id: 'reports',
        title: 'nav.reports',
        links: [
          {
            label: 'nav.wfGenericReport',
            path: ROUTE_PATHS.WORKFLOW.GENERIC_REPORT,
          },
        ],
      },
      {
        id: 'setup',
        title: 'nav.setup',
        links: [
          {
            label: 'nav.wfActivityTypes',
            path: ROUTE_PATHS.WORKFLOW.ACTIVITY_TYPES,
            permission: PERMISSIONS.WF_ACTIVITY_TYPE_VIEW,
          },
          { label: 'nav.wfDataTypes', path: ROUTE_PATHS.WORKFLOW.DATA_TYPES },
          {
            label: 'nav.wfControls',
            path: ROUTE_PATHS.WORKFLOW.CONTROLS,
            permission: PERMISSIONS.WF_CONTROL_VIEW,
          },
          {
            label: 'nav.wfPriorities',
            path: ROUTE_PATHS.WORKFLOW.PRIORITIES,
            permission: PERMISSIONS.WF_PRIORITY_VIEW,
          },
          {
            label: 'nav.wfVariables',
            path: ROUTE_PATHS.WORKFLOW.VARIABLES,
            permission: PERMISSIONS.WF_VARIABLE_VIEW,
          },
          {
            label: 'nav.wfSteps',
            path: ROUTE_PATHS.WORKFLOW.STEPS,
            permission: PERMISSIONS.WF_STEP_VIEW,
          },
          {
            label: 'nav.processBuilder',
            path: ROUTE_PATHS.PROCESS_BUILDER_NEW,
          },
          {
            label: 'nav.wfActivities',
            path: ROUTE_PATHS.WORKFLOW.ACTIVITIES,
            permission: PERMISSIONS.WF_ACTIVITY_VIEW,
          },
          {
            label: 'nav.wfPerformers',
            path: ROUTE_PATHS.WORKFLOW.PERFORMERS,
            permission: PERMISSIONS.WF_PERFORMER_VIEW,
          },
          {
            label: 'nav.workflowCategories',
            path: ROUTE_PATHS.WORKFLOW.CATEGORIES,
            permission: PERMISSIONS.WF_CATEGORY_VIEW,
          },
          {
            label: 'nav.workflowProcesses',
            path: ROUTE_PATHS.WORKFLOW.PROCESSES,
            permission: PERMISSIONS.WF_PROCESS_VIEW,
          },
          {
            label: 'nav.printTemplates',
            path: ROUTE_PATHS.WORKFLOW.PRINT_TEMPLATES,
            permission: PERMISSIONS.WF_PRINT_TEMPLATE_VIEW,
          },
        ],
      },
    ],
  },
  'mod-SystemAdministration': {
    moduleId: 'mod-SystemAdministration',
    label: 'nav.systemAdmin',
    icon: 'admin',
    defaultPath: ROUTE_PATHS.SYSTEM_ADMINISTRATION.SETTINGS,
    matchPath: ROUTE_PATHS.SYSTEM_ADMINISTRATION.ROOT,
    sections: [
      {
        id: 'users',
        title: 'nav.users',
        links: [
          // Pending page: users (SysUserInfo).
          {
            label: 'nav.users',
          },
        ],
      },
      {
        id: 'security',
        title: 'nav.security',
        links: [
          // Pending page: assign users to roles (SysUserRole).
          {
            label: 'nav.assignUsersToRoles',
          },
          // Pending page: security configuration (role, duty and privilege permissions).
          {
            label: 'nav.securityConfiguration',
          },
        ],
      },
      {
        id: 'workspaces',
        title: 'nav.workspaces',
        links: [
          // Pending page: data management (import and export projects).
          {
            label: 'nav.dataManagement',
          },
        ],
      },
      {
        id: 'inquiries',
        title: 'nav.inquiries',
        links: [
          {
            label: 'nav.batchJobs',
            path: ROUTE_PATHS.SYSTEM_ADMINISTRATION.BACKGROUND_JOBS,
            permission: PERMISSIONS.BACKGROUND_JOB_VIEW,
          },
          {
            label: 'nav.batchJobActivePeriods',
            path: ROUTE_PATHS.SYSTEM_ADMINISTRATION.BATCH_JOB_ACTIVE_PERIODS,
            permission: PERMISSIONS.BACKGROUND_JOB_VIEW,
          },
        ],
      },
      {
        id: 'setup',
        title: 'nav.setup',
        links: [
          {
            label: 'nav.batchGroups',
            path: ROUTE_PATHS.SYSTEM_ADMINISTRATION.BATCH_GROUPS,
            permission: PERMISSIONS.BACKGROUND_JOB_VIEW,
          },
          {
            label: 'nav.systemParameters',
            path: ROUTE_PATHS.SYSTEM_ADMINISTRATION.SETTINGS,
          },
          {
            label: 'nav.numberSequences',
            path: ROUTE_PATHS.SYSTEM_ADMINISTRATION.NUMBER_SEQUENCES,
            permission: PERMISSIONS.NUMBER_SEQUENCE_VIEW,
          },
        ],
      },
    ],
  },
};

export const getModuleNavLinkPermission = (link: ModuleNavLink): PermissionCode | undefined =>
  link.permission ?? getRoutePermission(link.path);

export const isRegisteredModuleNavLink = (link: ModuleNavLink): boolean =>
  !link.path || getPageDefinition(link.path) !== undefined;

export const filterModuleNavigation = (
  configs: Record<string, ModuleNavConfig>
): Record<string, ModuleNavConfig> =>
  Object.fromEntries(
    Object.entries(configs).flatMap(([key, config]) => {
      if (!getPageDefinition(config.defaultPath)) return [];

      const sections = config.sections
        .map((section) => ({
          ...section,
          links: section.links.filter(isRegisteredModuleNavLink),
        }))
        .filter((section) => section.links.length > 0);

      return sections.length > 0 ? [[key, { ...config, sections }]] : [];
    })
  );

export const AVAILABLE_MODULE_NAV_CONFIGS = filterModuleNavigation(MODULE_NAV_CONFIGS);
