import { LEGACY_TAX_ROUTE_PATHS } from '@modules/finance/tax/routes/taxRoutePaths';
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { matchPath } from 'react-router-dom';
import { PERMISSIONS, type PermissionCode } from '@core/permissions/permissions';
import { ROUTE_PATHS } from './routePaths';
import {
  accountContactsRoute,
  contactDetailsRoute,
} from '@modules/finance/foundation/contacts/routes/contactRoutes';
import { PARTY_BALANCE_ROUTE_PATHS } from '@modules/finance/party-balances/routes/partyBalanceRoutePaths';

export interface AppPageDefinition {
  id: string;
  path: string;
  permission?: PermissionCode;
  component: LazyExoticComponent<ComponentType>;
}

const lazyPage = <TModule extends object>(
  importer: () => Promise<TModule>,
  select: (module: TModule) => ComponentType
) => lazy(async () => ({ default: select(await importer()) }));

export const APP_PAGE_DEFINITIONS: readonly AppPageDefinition[] = [
  {
    id: 'foundation-payment-terms',
    path: ROUTE_PATHS.FOUNDATION.PAYMENT_TERMS,
    permission: PERMISSIONS.PAYMENT_TERM_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/payment-setup/pages/CustPaymTermPage'),
      (module) => module.CustPaymTerm
    ),
  },
  {
    id: 'foundation-payment-days',
    path: ROUTE_PATHS.FOUNDATION.PAYMENT_DAYS,
    permission: PERMISSIONS.PAYMENT_TERM_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/payment-setup/pages/PaymentDayPage'),
      (module) => module.PaymentDayPage
    ),
  },
  {
    id: 'foundation-payment-schedules',
    path: ROUTE_PATHS.FOUNDATION.PAYMENT_SCHEDULES,
    permission: PERMISSIONS.PAYMENT_SCHEDULE_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/payment-setup/pages/PaymentSchedulePage'),
      (module) => module.PaymentSchedulePage
    ),
  },
  {
    id: 'foundation-cash-discounts',
    path: ROUTE_PATHS.FOUNDATION.CASH_DISCOUNTS,
    permission: PERMISSIONS.PAYMENT_TERM_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/payment-setup/pages/CashDiscountPage'),
      (module) => module.CashDiscountPage
    ),
  },
  {
    id: 'CustomerBankAccountsPage',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMER_BANK_ACCOUNTS,
    permission: PERMISSIONS.CUSTOMER_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/customer/pages/CustomerBankAccountsPage'),
      (module) => module.CustomerBankAccountsPage
    ),
  },
  {
    id: 'VendParametersPage',
    path: ROUTE_PATHS.GENERAL_LEDGER.VENDOR_PARAMETERS,
    permission: PERMISSIONS.VENDOR_PARAMETERS_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-payable/parameters/pages/VendParametersPage'),
      (module) => module.VendParametersPage
    ),
  },
  {
    id: 'PaymentDayPage',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.PAYMENT_DAYS,
    permission: PERMISSIONS.PAYMENT_TERM_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/payment-setup/pages/PaymentDayPage'),
      (module) => module.PaymentDayPage
    ),
  },
  {
    id: 'PaymentSchedulePage',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.PAYMENT_SCHEDULES,
    permission: PERMISSIONS.PAYMENT_SCHEDULE_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/payment-setup/pages/PaymentSchedulePage'),
      (module) => module.PaymentSchedulePage
    ),
  },
  {
    id: 'CashDiscountPage',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CASH_DISCOUNTS,
    permission: PERMISSIONS.PAYMENT_TERM_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/payment-setup/pages/CashDiscountPage'),
      (module) => module.CashDiscountPage
    ),
  },
  {
    id: 'LedgerJournalListCustPaym',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.LEDGER_JOURNAL_LIST_CUST_PAYM,
    permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/payment/pages/LedgerJournalListCustPaym'),
      (module) => module.LedgerJournalListCustPaym
    ),
  },
  {
    id: 'LedgerJournalTransCustPaym',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.LEDGER_JOURNAL_TRANS_CUST_PAYM,
    permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/payment/pages/LedgerJournalTransCustPaym'),
      (module) => module.LedgerJournalTransCustPaym
    ),
  },
  {
    id: 'LedgerJournalListVendPaym',
    path: ROUTE_PATHS.GENERAL_LEDGER.LEDGER_JOURNAL_LIST_VEND_PAYM,
    permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-payable/payment/pages/LedgerJournalListVendPaym'),
      (module) => module.LedgerJournalListVendPaym
    ),
  },
  {
    id: 'LedgerJournalTransVendPaym',
    path: ROUTE_PATHS.GENERAL_LEDGER.LEDGER_JOURNAL_TRANS_VEND_PAYM,
    permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-payable/payment/pages/LedgerJournalTransVendPaym'),
      (module) => module.LedgerJournalTransVendPaym
    ),
  },
  {
    id: 'VendTrans',
    path: ROUTE_PATHS.GENERAL_LEDGER.VEND_TRANS,
    permission: PERMISSIONS.VENDOR_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-payable/vendor/pages/VendTrans'),
      (module) => module.VendTrans
    ),
  },
  {
    id: 'VendStatistics',
    path: ROUTE_PATHS.GENERAL_LEDGER.VEND_STATISTICS,
    permission: PERMISSIONS.VENDOR_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-payable/vendor/pages/VendStatistics'),
      (module) => module.VendStatistics
    ),
  },
  {
    id: 'VendAgingStatistics',
    path: ROUTE_PATHS.GENERAL_LEDGER.VEND_AGING_STATISTICS,
    permission: PERMISSIONS.VENDOR_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-payable/vendor/pages/VendAgingStatistics'),
      (module) => module.VendAgingStatistics
    ),
  },
  {
    id: 'VendSettlement',
    path: ROUTE_PATHS.GENERAL_LEDGER.VEND_SETTLEMENT,
    permission: PERMISSIONS.VENDOR_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-payable/vendor/pages/VendSettlement'),
      (module) => module.VendSettlement
    ),
  },
  {
    id: 'LedgerJournalListDaily',
    path: ROUTE_PATHS.GENERAL_LEDGER.LEDGER_JOURNAL_LIST_DAILY,
    permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/journal/pages/LedgerJournalDailyPages'),
      (module) => module.LedgerJournalListDaily
    ),
  },
  {
    id: 'LedgerJournalSetup',
    path: ROUTE_PATHS.GENERAL_LEDGER.LEDGER_JOURNAL_SETUP,
    permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/journal/pages/LedgerJournalSetupPage'),
      (module) => module.LedgerJournalSetupPage
    ),
  },
  {
    id: 'LedgerJournalTransDaily',
    path: ROUTE_PATHS.GENERAL_LEDGER.LEDGER_JOURNAL_TRANS_DAILY,
    permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/journal/pages/LedgerJournalDailyPages'),
      (module) => module.LedgerJournalTransDaily
    ),
  },
  ...[
    {
      id: 'CustFreeInvoiceNewPage',
      path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.FREE_TEXT_INVOICE_NEW,
      permission: PERMISSIONS.FREE_TEXT_INVOICE_CREATE,
    },
    {
      id: 'CustFreeInvoiceDetailsPage',
      path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.FREE_TEXT_INVOICE_DETAILS,
      permission: PERMISSIONS.FREE_TEXT_INVOICE_VIEW,
    },
  ].map((route) => ({
    ...route,
    component: lazyPage(
      () =>
        import('@modules/finance/accounts-receivable/free-text-invoice/pages/CustFreeInvoiceDetailsPage'),
      (module) => module.CustFreeInvoiceDetailsPage
    ),
  })),
  {
    id: 'CustFreeInvoiceListPage',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.FREE_TEXT_INVOICES,
    permission: PERMISSIONS.FREE_TEXT_INVOICE_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/accounts-receivable/free-text-invoice/pages/CustFreeInvoiceListPage'),
      (module) => module.CustFreeInvoiceListPage
    ),
  },
  ...[accountContactsRoute, contactDetailsRoute].map((path, index) => ({
    id: index ? 'ContactPerson' : 'view-contacts',
    path,
    permission: PERMISSIONS.CONTACT_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/contacts/pages/AccountContactsPage'),
      (module) => module.AccountContactsPage
    ),
  })),
  {
    id: 'CustTrans',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUST_TRANS,
    permission: PERMISSIONS.CUSTOMER_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/customer/pages/CustTrans'),
      (module) => module.CustTrans
    ),
  },
  {
    id: 'CustTransGlobal',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUST_TRANS_GLOBAL,
    permission: PERMISSIONS.CUSTOMER_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/customer/pages/CustTransGlobal'),
      (module) => module.CustTransGlobal
    ),
  },
  {
    id: 'CustAgingStatistics',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUST_AGING_STATISTICS,
    permission: PERMISSIONS.CUSTOMER_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/customer/pages/CustAgingStatistics'),
      (module) => module.CustAgingStatistics
    ),
  },
  {
    id: 'CustStatistics',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUST_STATISTICS,
    permission: PERMISSIONS.CUSTOMER_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/customer/pages/CustStatistics'),
      (module) => module.CustStatistics
    ),
  },
  {
    id: 'CustSettlement',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUST_SETTLEMENT,
    permission: PERMISSIONS.CUSTOMER_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/customer/pages/CustSettlement'),
      (module) => module.CustSettlement
    ),
  },
  {
    id: 'customer-open-transactions',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMER_OPEN_TRANSACTIONS,
    permission: PERMISSIONS.CUSTOMER_TRANSACTION_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/accounts-receivable/customer/pages/CustomerOpenTransactionsPage'),
      (module) => module.CustomerOpenTransactionsPage
    ),
  },
  {
    id: 'cust-open-balance-currency',
    path: PARTY_BALANCE_ROUTE_PATHS.CUSTOMER_BALANCE,
    permission: PERMISSIONS.CUSTOMER_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/party-balances/pages/PartyBalancePage'),
      (module) => module.CustOpenBalanceCurrency
    ),
  },
  {
    id: 'vend-open-balance-currency',
    path: PARTY_BALANCE_ROUTE_PATHS.VENDOR_BALANCE,
    permission: PERMISSIONS.VENDOR_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/party-balances/pages/PartyBalancePage'),
      (module) => module.VendOpenBalanceCurrency
    ),
  },
  {
    id: 'customer-posting-profiles',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMER_POSTING_PROFILES,
    permission: PERMISSIONS.CUSTOMER_POSTING_PROFILE_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/setup/pages/CustomerPostingProfilesPage'),
      (module) => module.CustomerPostingProfilesPage
    ),
  },
  {
    id: 'trade-agreement-journals',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.TRADE_AGREEMENT_JOURNALS,
    permission: PERMISSIONS.TRADE_AGREEMENT_JOURNAL_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/accounts-receivable/price-discount/pages/TradeAgreementJournalPage'),
      (module) => module.TradeAgreementJournalPage
    ),
  },
  {
    id: 'price-discount-groups',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.PRICE_DISCOUNT_GROUPS,
    permission: PERMISSIONS.PRICE_DISCOUNT_GROUP_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/accounts-receivable/price-discount/pages/PriceDiscountGroupPage'),
      (module) => module.PriceDiscountGroupPage
    ),
  },
  {
    id: 'trade-agreement-journal-names',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.TRADE_AGREEMENT_JOURNAL_NAMES,
    permission: PERMISSIONS.TRADE_AGREEMENT_JOURNAL_NAME_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/accounts-receivable/price-discount/pages/TradeAgreementJournalNamePage'),
      (module) => module.TradeAgreementJournalNamePage
    ),
  },
  {
    id: 'dashboard',
    path: ROUTE_PATHS.DASHBOARD,
    permission: PERMISSIONS.DASHBOARD_VIEW,
    component: lazyPage(
      () => import('@modules/dashboard/pages/DashboardPage'),
      (module) => module.DashboardPage
    ),
  },
  {
    id: 'customers',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMERS,
    permission: PERMISSIONS.CUSTOMER_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/customer/pages/CustomerListPage'),
      (module) => module.CustomerListPage
    ),
  },
  {
    id: 'customer-groups',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMER_GROUPS,
    permission: PERMISSIONS.CUSTOMER_GROUP_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/accounts-receivable/customer-group/pages/CustomerGroupListPage'),
      (module) => module.CustomerGroupListPage
    ),
  },
  {
    id: 'customer-details',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMER_DETAILS,
    permission: PERMISSIONS.CUSTOMER_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/customer/pages/CustTablePage'),
      (module) => module.CustTablePage
    ),
  },
  {
    id: 'customer-reimbursement',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMER_REIMBURSEMENT,
    permission: PERMISSIONS.CUSTOMER_PAYMENT_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/accounts-receivable/reimbursement/pages/CustReimbursementPage'),
      (module) => module.CustReimbursementPage
    ),
  },
  {
    id: 'customer-parameters',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMER_PARAMETERS,
    permission: PERMISSIONS.CUSTOMER_PARAMETERS_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/setup/pages/CustParametersPage'),
      (module) => module.CustParametersPage
    ),
  },
  {
    id: 'tax-parameters',
    path: ROUTE_PATHS.TAX.TAX_PARAMETERS,
    permission: PERMISSIONS.TAX_GROUP_VIEW,
    component: lazyPage(
      () => import('@modules/finance/tax/pages/TaxParametersPage'),
      (module) => module.TaxParametersPage
    ),
  },
  {
    id: 'credit-collections-holds',
    path: ROUTE_PATHS.CREDIT_LIMIT.HOLDS,
    permission: PERMISSIONS.CUSTOMER_PARAMETERS_VIEW,
    component: lazyPage(
      () => import('@modules/finance/credit-limit-management/pages/CreditCollectionsPages'),
      (module) => module.CredManTableListPage
    ),
  },
  {
    id: 'credit-collections-adjustments',
    path: ROUTE_PATHS.CREDIT_LIMIT.ADJUSTMENTS,
    permission: PERMISSIONS.CUSTOMER_PARAMETERS_VIEW,
    component: lazyPage(
      () => import('@modules/finance/credit-limit-management/pages/CreditCollectionsPages'),
      (module) => module.CredManCreditLimitAdjTablePage
    ),
  },
  {
    id: 'credit-collections-adjustment_lines',
    path: ROUTE_PATHS.CREDIT_LIMIT.ADJUSTMENT_LINES,
    permission: PERMISSIONS.CUSTOMER_PARAMETERS_VIEW,
    component: lazyPage(
      () => import('@modules/finance/credit-limit-management/pages/CreditCollectionsPages'),
      (module) => module.CredManCreditLimitAdjTransPage
    ),
  },
  {
    id: 'credit-collections-groups',
    path: ROUTE_PATHS.CREDIT_LIMIT.GROUPS,
    permission: PERMISSIONS.CUSTOMER_PARAMETERS_VIEW,
    component: lazyPage(
      () => import('@modules/finance/credit-limit-management/pages/CreditCollectionsPages'),
      (module) => module.CredManGroupPage
    ),
  },
  {
    id: 'credit-collections-reasons',
    path: ROUTE_PATHS.CREDIT_LIMIT.REASONS,
    permission: PERMISSIONS.CUSTOMER_PARAMETERS_VIEW,
    component: lazyPage(
      () => import('@modules/finance/credit-limit-management/pages/CreditCollectionsPages'),
      (module) => module.CredManReasonTablePage
    ),
  },
  {
    id: 'credit-limit-management',
    path: ROUTE_PATHS.CREDIT_LIMIT.PARAMETERS,
    permission: PERMISSIONS.CUSTOMER_PARAMETERS_VIEW,
    component: lazyPage(
      () => import('@modules/finance/credit-limit-management/pages/CreditLimitManagementPage'),
      (module) => module.CreditLimitManagementPage
    ),
  },
  {
    id: 'ledger-parameters',
    path: ROUTE_PATHS.GENERAL_LEDGER.LEDGER_PARAMETERS,
    permission: PERMISSIONS.LEDGER_PARAMETERS_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/parameters/pages/LedgerParametersPage'),
      (module) => module.LedgerParametersPage
    ),
  },
  {
    id: 'main-account-categories',
    path: ROUTE_PATHS.GENERAL_LEDGER.MAIN_ACCOUNT_CATEGORIES,
    permission: PERMISSIONS.MAIN_ACCOUNT_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/general-ledger/main-account-category/pages/MainAccountCategoryPage'),
      (module) => module.MainAccountCategoryPage
    ),
  },
  {
    id: 'ledger',
    path: ROUTE_PATHS.GENERAL_LEDGER.LEDGER,
    permission: PERMISSIONS.LEDGER_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/ledger/pages/LedgerPage'),
      (module) => module.LedgerPage
    ),
  },
  {
    id: 'year-end-close',
    path: ROUTE_PATHS.GENERAL_LEDGER.YEAR_END_CLOSE,
    permission: PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/year-end-close/pages/YearEndClosePage'),
      (module) => module.YearEndClosePage
    ),
  },
  {
    id: 'foreign-currency-revaluation',
    path: ROUTE_PATHS.GENERAL_LEDGER.FOREIGN_CURRENCY_REVALUATION,
    permission: PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/general-ledger/currency-revaluation/pages/ForeignCurrencyRevaluationPage'),
      (module) => module.ForeignCurrencyRevaluationPage
    ),
  },
  {
    id: 'currency-revaluation-accounts',
    path: ROUTE_PATHS.GENERAL_LEDGER.CURRENCY_REVALUATION_ACCOUNTS,
    permission: PERMISSIONS.LEDGER_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/ledger/pages/CurrencyRevaluationAccountsPage'),
      (module) => module.CurrencyRevaluationAccountsPage
    ),
  },
  {
    id: 'fiscal-calendars',
    path: ROUTE_PATHS.GENERAL_LEDGER.FISCAL_CALENDARS,
    permission: PERMISSIONS.FISCAL_CALENDAR_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/fiscal-calendar/pages/FiscalCalendarsPage'),
      (module) => module.FiscalCalendarsPage
    ),
  },
  {
    id: 'ledger-calendars',
    path: ROUTE_PATHS.GENERAL_LEDGER.LEDGER_CALENDARS,
    permission: PERMISSIONS.FISCAL_CALENDAR_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/fiscal-calendar/pages/LedgerCalendarsPage'),
      (module) => module.LedgerCalendarsPage
    ),
  },
  {
    id: 'trial-balance',
    path: ROUTE_PATHS.GENERAL_LEDGER.TRIAL_BALANCE,
    permission: PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/trial-balance/pages/TrialBalancePage'),
      (module) => module.TrialBalancePage
    ),
  },
  {
    id: 'account-structures',
    path: ROUTE_PATHS.GENERAL_LEDGER.ACCOUNT_STRUCTURES,
    permission: PERMISSIONS.DIMENSION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/dimensions/pages/AccountStructuresPage'),
      (module) => module.AccountStructuresPage
    ),
  },
  {
    id: 'financial-dimensions',
    path: ROUTE_PATHS.GENERAL_LEDGER.FINANCIAL_DIMENSIONS,
    permission: PERMISSIONS.DIMENSION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/dimensions/pages/FinancialDimensionsPage'),
      (module) => module.FinancialDimensionsPage
    ),
  },
  {
    id: 'financial-dimension-values',
    path: ROUTE_PATHS.GENERAL_LEDGER.FINANCIAL_DIMENSION_VALUES,
    permission: PERMISSIONS.DIMENSION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/dimensions/pages/FinancialDimensionValuesPage'),
      (module) => module.FinancialDimensionValuesPage
    ),
  },
  {
    id: 'financial-dimension-sets',
    path: ROUTE_PATHS.GENERAL_LEDGER.FINANCIAL_DIMENSION_SETS,
    permission: PERMISSIONS.DIMENSION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/dimensions/pages/FinancialDimensionSetsPage'),
      (module) => module.FinancialDimensionSetsPage
    ),
  },
  {
    id: 'ledger-reasons',
    path: ROUTE_PATHS.GENERAL_LEDGER.LEDGER_REASONS,
    permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/reasons/pages/ReasonAreaPage'),
      (module) => module.LedgerReasonsPage
    ),
  },
  {
    id: 'customer-reasons',
    path: ROUTE_PATHS.GENERAL_LEDGER.CUSTOMER_REASONS,
    permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/reasons/pages/ReasonAreaPage'),
      (module) => module.CustReasonsPage
    ),
  },
  {
    id: 'vendor-reasons',
    path: ROUTE_PATHS.GENERAL_LEDGER.VENDOR_REASONS,
    permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/reasons/pages/ReasonAreaPage'),
      (module) => module.VendReasonsPage
    ),
  },
  {
    id: 'financial-reasons',
    path: ROUTE_PATHS.GENERAL_LEDGER.FINANCIAL_REASONS,
    permission: PERMISSIONS.LEDGER_JOURNAL_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/reasons/pages/ReasonTablePage'),
      (module) => module.ReasonTablePage
    ),
  },
  {
    id: 'vendor-payment-methods',
    path: ROUTE_PATHS.GENERAL_LEDGER.VENDOR_PAYMENT_METHODS,
    permission: PERMISSIONS.VENDOR_PAYMENT_METHOD_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/payment-setup/pages/VendPaymModePage'),
      (module) => module.VendPaymMode
    ),
  },
  {
    id: 'customer-payment-methods',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMER_PAYMENT_METHODS,
    permission: PERMISSIONS.PAYMENT_METHOD_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/payment-setup/pages/CustPaymModePage'),
      (module) => module.CustPaymMode
    ),
  },
  {
    id: 'customer-payment-terms',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMER_PAYMENT_TERMS,
    permission: PERMISSIONS.PAYMENT_TERM_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/payment-setup/pages/CustPaymTermPage'),
      (module) => module.CustPaymTerm
    ),
  },
  {
    id: 'backorder-lines',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.BACKORDER_LINES,
    permission: PERMISSIONS.SALES_ORDER_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/sales-order/pages/SalesLineBackOrderPage'),
      (module) => module.SalesLineBackOrderPage
    ),
  },
  {
    id: 'sales-orders',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.SALES_ORDERS,
    permission: PERMISSIONS.SALES_ORDER_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/sales-order/pages/SalesOrderListPage'),
      (module) => module.SalesOrderListPage
    ),
  },
  {
    id: 'sales-order-details',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.SALES_ORDER_DETAILS,
    permission: PERMISSIONS.SALES_ORDER_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/sales-order/pages/SalesOrderDetailsPage'),
      (module) => module.SalesOrderDetailsPage
    ),
  },
  {
    id: 'sales-order-charges',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.SALES_ORDER_CHARGES,
    permission: PERMISSIONS.SALES_ORDER_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/sales-order/pages/SalesOrderChargesPage'),
      (module) => module.SalesOrderChargesPage
    ),
  },
  {
    id: 'cust-sales-lines',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUST_SALES_LINES,
    permission: PERMISSIONS.SALES_ORDER_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/invoice/pages/CustSalesLines'),
      (module) => module.CustSalesLines
    ),
  },
  {
    id: 'main-accounts',
    path: ROUTE_PATHS.GENERAL_LEDGER.MAIN_ACCOUNTS,
    permission: PERMISSIONS.MAIN_ACCOUNT_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/main-account/pages/MainAccountDetails'),
      (module) => module.MainAccountDetails
    ),
  },
  {
    id: 'charts-of-accounts',
    path: ROUTE_PATHS.GENERAL_LEDGER.CHARTS_OF_ACCOUNTS,
    permission: PERMISSIONS.MAIN_ACCOUNT_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/general-ledger/chart-of-accounts/pages/LedgerChartOfAccountsPage'),
      (module) => module.LedgerChartOfAccountsPage
    ),
  },
  {
    id: 'LedgerTransVoucher',
    path: ROUTE_PATHS.GENERAL_LEDGER.VOUCHER_TRANSACTIONS,
    permission: PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/voucher/pages/LedgerTransVoucher'),
      (module) => module.LedgerTransVoucher
    ),
  },
  {
    id: 'TaxTrans',
    path: ROUTE_PATHS.TAX.POSTED_SALES_TAX,
    permission: PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW,
    component: lazyPage(
      () => import('@modules/finance/tax/pages/TaxTransPage'),
      (module) => module.TaxTransPage
    ),
  },
  {
    id: 'LedgerTransAccount',
    path: ROUTE_PATHS.GENERAL_LEDGER.LEDGER_TRANS_ACCOUNT,
    permission: PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/voucher/pages/LedgerTransAccount'),
      (module) => module.LedgerTransAccount
    ),
  },
  {
    id: 'TransactionLog',
    path: ROUTE_PATHS.GENERAL_LEDGER.AUDIT_TRAIL,
    permission: PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/voucher/pages/AuditTrail'),
      (module) => module.AuditTrail
    ),
  },
  {
    id: 'OriginalDocuments',
    path: ROUTE_PATHS.GENERAL_LEDGER.ORIGINAL_DOCUMENT,
    permission: PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/voucher/pages/OriginalDocument'),
      (module) => module.OriginalDocument
    ),
  },
  {
    id: 'AccountingSourceExplorer',
    path: ROUTE_PATHS.GENERAL_LEDGER.ACCOUNTING_SOURCE_EXPLORER,
    permission: PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/voucher/pages/AccountingSourceExplorer'),
      (module) => module.AccountingSourceExplorer
    ),
  },
  {
    id: 'LedgerTransBase',
    path: ROUTE_PATHS.GENERAL_LEDGER.TRANSACTION_ORIGIN,
    permission: PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/voucher/pages/TransactionOrigin'),
      (module) => module.TransactionOrigin
    ),
  },
  {
    id: 'TransactionReversalTrans',
    path: ROUTE_PATHS.GENERAL_LEDGER.REVERSED_TRACING,
    permission: PERMISSIONS.LEDGER_JOURNAL_ENTRY_VIEW,
    component: lazyPage(
      () => import('@modules/finance/general-ledger/voucher/pages/ReversedTracing'),
      (module) => module.ReversedTracing
    ),
  },
  {
    id: 'cust-invoice-journal',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUST_INVOICE_JOURNAL,
    permission: PERMISSIONS.SALES_ORDER_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/invoice/pages/CustInvoiceJournal'),
      (module) => module.CustInvoiceJournal
    ),
  },
  {
    id: 'cust-open-invoices',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUST_OPEN_INVOICES,
    permission: PERMISSIONS.SALES_ORDER_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/invoice/pages/CustOpenInvoices'),
      (module) => module.CustOpenInvoices
    ),
  },
  {
    id: 'cust-confirm-journal',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUST_CONFIRM_JOURNAL,
    permission: PERMISSIONS.SALES_ORDER_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/accounts-receivable/sales-order-confirm/pages/CustConfirmJournal'),
      (module) => module.CustConfirmJournal
    ),
  },
  {
    id: 'customer-packing-slips',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUSTOMER_PACKING_SLIPS,
    permission: PERMISSIONS.SALES_ORDER_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/sales-order/pages/CustPackingSlipJournal'),
      (module) => module.CustPackingSlipJournal
    ),
  },
  {
    id: 'cust-packing-slip-journal',
    path: ROUTE_PATHS.ACCOUNTS_RECEIVABLE.CUST_PACKING_SLIP_JOURNAL,
    permission: PERMISSIONS.SALES_ORDER_VIEW,
    component: lazyPage(
      () => import('@modules/finance/accounts-receivable/sales-order/pages/CustPackingSlipJournal'),
      (module) => module.CustPackingSlipJournal
    ),
  },
  {
    id: 'inventory-transactions',
    path: ROUTE_PATHS.INVENTORY.TRANSACTIONS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/inquiries/pages/InventTransPage'),
      (module) => module.InventTransPage
    ),
  },
  {
    id: 'inventory-on-hand',
    path: ROUTE_PATHS.INVENTORY.ON_HAND,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/inquiries/pages/InventOnHandPage'),
      (module) => module.InventOnHandPage
    ),
  },
  {
    id: 'products',
    path: ROUTE_PATHS.PRODUCT_INFORMATION.PRODUCTS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/product-information/products/pages/EcoResDistinctProductListPage'),
      (module) => module.EcoResDistinctProductListPage
    ),
  },
  {
    id: 'product-details',
    path: ROUTE_PATHS.PRODUCT_INFORMATION.PRODUCT_DETAILS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/product-information/products/pages/EcoResDistinctProductDetailsPage'),
      (module) => module.EcoResDistinctProductDetailsPage
    ),
  },
  {
    id: 'released-products',
    path: ROUTE_PATHS.PRODUCT_INFORMATION.RELEASED_PRODUCTS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/product-information/products/pages/EcoResProductListPage'),
      (module) => module.EcoResProductListPage
    ),
  },
  {
    id: 'product-release',
    path: ROUTE_PATHS.PRODUCT_INFORMATION.PRODUCT_RELEASE,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_CREATE,
    component: lazyPage(
      () => import('@modules/finance/product-information/products/pages/EcoResProductReleasePage'),
      (module) => module.EcoResProductReleasePage
    ),
  },
  {
    id: 'released-product-details',
    path: ROUTE_PATHS.PRODUCT_INFORMATION.RELEASED_PRODUCT_DETAILS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/product-information/products/pages/EcoResProductDetailsPage'),
      (module) => module.EcoResProductDetailsPage
    ),
  },
  {
    id: 'inventory-parameters',
    path: ROUTE_PATHS.INVENTORY.PARAMETERS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/setup/pages/InventParametersPage'),
      (module) => module.InventParametersPage
    ),
  },
  {
    id: 'inventory-sites',
    path: ROUTE_PATHS.INVENTORY.SITES,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/warehouses/pages/InventSitePage'),
      (module) => module.InventSitePage
    ),
  },
  {
    id: 'inventory-journal-names',
    path: ROUTE_PATHS.INVENTORY.JOURNAL_NAMES,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/journal/pages/InventJournalNamePage'),
      (module) => module.InventJournalNamePage
    ),
  },
  {
    id: 'inventory-movement-journals',
    path: ROUTE_PATHS.INVENTORY.MOVEMENT_JOURNALS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/journal/pages/InventJournalTableMovementPage'),
      (module) => module.InventJournalTableMovementPage
    ),
  },
  {
    id: 'inventory-movement-journal-details',
    path: ROUTE_PATHS.INVENTORY.MOVEMENT_JOURNAL_DETAILS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/inventory/journal/pages/InventJournalTransMovementDetailsPage'),
      (module) => module.InventJournalTransMovementDetailsPage
    ),
  },
  {
    id: 'inventory-adjustment-journals',
    path: ROUTE_PATHS.INVENTORY.ADJUSTMENT_JOURNALS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/journal/pages/InventJournalTableAdjustmentPage'),
      (module) => module.InventJournalTableAdjustmentPage
    ),
  },
  {
    id: 'inventory-adjustment-journal-details',
    path: ROUTE_PATHS.INVENTORY.ADJUSTMENT_JOURNAL_DETAILS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/inventory/journal/pages/InventJournalTransAdjustmentDetailsPage'),
      (module) => module.InventJournalTransAdjustmentDetailsPage
    ),
  },
  {
    id: 'inventory-transfer-journals',
    path: ROUTE_PATHS.INVENTORY.TRANSFER_JOURNALS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/journal/pages/InventJournalTableTransferPage'),
      (module) => module.InventJournalTableTransferPage
    ),
  },
  {
    id: 'inventory-transfer-journal-details',
    path: ROUTE_PATHS.INVENTORY.TRANSFER_JOURNAL_DETAILS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/inventory/journal/pages/InventJournalTransTransferDetailsPage'),
      (module) => module.InventJournalTransTransferDetailsPage
    ),
  },
  {
    id: 'inventory-counting-journals',
    path: ROUTE_PATHS.INVENTORY.COUNTING_JOURNALS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/journal/pages/InventJournalTableCountPage'),
      (module) => module.InventJournalTableCountPage
    ),
  },
  {
    id: 'inventory-counting-journal-details',
    path: ROUTE_PATHS.INVENTORY.COUNTING_JOURNAL_DETAILS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/journal/pages/InventJournalTransCountDetailsPage'),
      (module) => module.InventJournalTransCountDetailsPage
    ),
  },
  {
    id: 'inventory-transfer-orders',
    path: ROUTE_PATHS.INVENTORY.TRANSFER_ORDERS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/transfer-orders/pages/InventTransferOrderListPage'),
      (module) => module.InventTransferOrderListPage
    ),
  },
  {
    id: 'inventory-transfer-order-details',
    path: ROUTE_PATHS.INVENTORY.TRANSFER_ORDER_DETAILS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/inventory/transfer-orders/pages/InventTransferOrderDetailsPage'),
      (module) => module.InventTransferOrderDetailsPage
    ),
  },
  {
    id: 'inventory-closing',
    path: ROUTE_PATHS.INVENTORY.CLOSING,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/closing/pages/InventClosingPage'),
      (module) => module.InventClosingPage
    ),
  },
  {
    id: 'inventory-batches',
    path: ROUTE_PATHS.INVENTORY.BATCHES,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/batches/pages/InventBatchPage'),
      (module) => module.InventBatchPage
    ),
  },
  {
    id: 'inventory-charge-groups',
    path: ROUTE_PATHS.INVENTORY.CHARGE_GROUPS,
    permission: PERMISSIONS.MARKUP_TABLE_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/charges/pages/MarkupGroupPage'),
      (module) => module.InventMarkupGroupPage
    ),
  },
  {
    id: 'inventory-units-of-measure',
    path: ROUTE_PATHS.INVENTORY.UNITS_OF_MEASURE,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/units-of-measure/pages/UnitOfMeasurePage'),
      (module) => module.UnitOfMeasurePage
    ),
  },
  {
    id: 'storage-dimension-groups',
    path: ROUTE_PATHS.PRODUCT_INFORMATION.STORAGE_DIMENSION_GROUPS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/product-information/dimension-groups/pages/EcoResStorageDimensionGroupPage'),
      (module) => module.EcoResStorageDimensionGroupPage
    ),
  },
  {
    id: 'tracking-dimension-groups',
    path: ROUTE_PATHS.PRODUCT_INFORMATION.TRACKING_DIMENSION_GROUPS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () =>
        import('@modules/finance/product-information/dimension-groups/pages/EcoResTrackingDimensionGroupPage'),
      (module) => module.EcoResTrackingDimensionGroupPage
    ),
  },
  {
    id: 'inventory-model-groups',
    path: ROUTE_PATHS.INVENTORY.MODEL_GROUPS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/item-groups/pages/InventModelGroupPage'),
      (module) => module.InventModelGroupPage
    ),
  },
  {
    id: 'inventory-item-groups',
    path: ROUTE_PATHS.INVENTORY.ITEM_GROUPS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/item-groups/pages/InventItemGroupPage'),
      (module) => module.InventItemGroupPage
    ),
  },
  {
    id: 'inventory-posting',
    path: ROUTE_PATHS.INVENTORY.POSTING,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/setup/pages/InventPostingPage'),
      (module) => module.InventPostingPage
    ),
  },
  {
    id: 'inventory-warehouses',
    path: ROUTE_PATHS.INVENTORY.WAREHOUSES,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/warehouses/pages/InventLocationPage'),
      (module) => module.InventLocationPage
    ),
  },
  {
    id: 'inventory-locations',
    path: ROUTE_PATHS.INVENTORY.INVENTORY_LOCATIONS,
    permission: PERMISSIONS.INVENTORY_TRANSACTION_VIEW,
    component: lazyPage(
      () => import('@modules/finance/inventory/warehouses/pages/WMSLocationPage'),
      (module) => module.WMSLocationPage
    ),
  },
  {
    id: 'currencies',
    path: ROUTE_PATHS.FOUNDATION.CURRENCIES,
    permission: PERMISSIONS.CURRENCY_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/currency/pages/CurrencyPage'),
      (module) => module.CurrencyPage
    ),
  },
  {
    id: 'exchange-rate-types',
    path: ROUTE_PATHS.FOUNDATION.EXCHANGE_RATE_TYPES,
    permission: PERMISSIONS.CURRENCY_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/exchange-rate/pages/ExchangeRateTypePage'),
      (module) => module.ExchangeRateTypePage
    ),
  },
  {
    id: 'exchange-rates',
    path: ROUTE_PATHS.FOUNDATION.EXCHANGE_RATES,
    permission: PERMISSIONS.CURRENCY_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/exchange-rate/pages/ExchangeRatePage'),
      (module) => module.ExchangeRatePage
    ),
  },
  {
    id: 'tax-authorities',
    path: ROUTE_PATHS.TAX.TAX_AUTHORITIES,
    permission: PERMISSIONS.TAX_AUTHORITY_VIEW,
    component: lazyPage(
      () => import('@modules/finance/tax/pages/TaxAuthorityPage'),
      (module) => module.TaxAuthorityPage
    ),
  },
  {
    id: 'tax-account-groups',
    path: ROUTE_PATHS.TAX.TAX_ACCOUNT_GROUPS,
    permission: PERMISSIONS.TAX_ACCOUNT_GROUP_VIEW,
    component: lazyPage(
      () => import('@modules/finance/tax/pages/TaxAccountGroupPage'),
      (module) => module.TaxAccountGroupPage
    ),
  },
  {
    id: 'charges-codes',
    path: ROUTE_PATHS.FOUNDATION.CHARGES_CODES,
    permission: PERMISSIONS.MARKUP_TABLE_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/charges/pages/MarkupTablePage'),
      (module) => module.MarkupTablePage
    ),
  },
  {
    id: 'customer-charges-groups',
    path: ROUTE_PATHS.FOUNDATION.CUSTOMER_CHARGES_GROUPS,
    permission: PERMISSIONS.MARKUP_TABLE_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/charges/pages/MarkupGroupPage'),
      (module) => module.CustMarkupGroupPage
    ),
  },
  {
    id: 'vendor-charges-groups',
    path: ROUTE_PATHS.FOUNDATION.VENDOR_CHARGES_GROUPS,
    permission: PERMISSIONS.MARKUP_TABLE_VIEW,
    component: lazyPage(
      () => import('@modules/finance/foundation/charges/pages/MarkupGroupPage'),
      (module) => module.VendMarkupGroupPage
    ),
  },
  {
    id: 'tax-periods',
    path: ROUTE_PATHS.TAX.TAX_PERIODS,
    permission: PERMISSIONS.TAX_PERIOD_VIEW,
    component: lazyPage(
      () => import('@modules/finance/tax/pages/TaxPeriodPage'),
      (module) => module.TaxPeriodPage
    ),
  },
  {
    id: 'tax-codes',
    path: ROUTE_PATHS.TAX.TAX_CODES,
    permission: PERMISSIONS.TAX_CODE_VIEW,
    component: lazyPage(
      () => import('@modules/finance/tax/pages/TaxTablePage'),
      (module) => module.TaxTablePage
    ),
  },
  {
    id: 'tax-groups',
    path: ROUTE_PATHS.TAX.TAX_GROUPS,
    permission: PERMISSIONS.TAX_GROUP_VIEW,
    component: lazyPage(
      () => import('@modules/finance/tax/pages/TaxGroupPage'),
      (module) => module.TaxGroupPage
    ),
  },
  {
    id: 'tax-item-groups',
    path: ROUTE_PATHS.TAX.TAX_ITEM_GROUPS,
    permission: PERMISSIONS.TAX_ITEM_GROUP_VIEW,
    component: lazyPage(
      () => import('@modules/finance/tax/pages/TaxItemGroupPage'),
      (module) => module.TaxItemGroupPage
    ),
  },
  {
    id: 'workflow-mail',
    path: ROUTE_PATHS.WORKFLOW.MAIL,
    component: lazyPage(
      () => import('@modules/workflow/pages/WfMailPage'),
      (module) => module.MailPage
    ),
  },
  {
    id: 'request-submission',
    path: ROUTE_PATHS.WORKFLOW.REQUEST_SUBMISSION,
    component: lazyPage(
      () => import('@modules/workflow/pages/WfRequestSubmissionPage'),
      (module) => module.RequestSubmissionPage
    ),
  },
  {
    id: 'request-from',
    path: ROUTE_PATHS.WORKFLOW.REQUEST_FROM,
    component: lazyPage(
      () => import('@modules/workflow/pages/WfRequestFromPage'),
      (module) => module.RequestFromPage
    ),
  },
  {
    id: 'workflow-processes',
    path: ROUTE_PATHS.WORKFLOW.PROCESSES,
    permission: PERMISSIONS.WF_PROCESS_VIEW,
    component: lazyPage(
      () => import('@modules/workflow/pages/WFProcessPage'),
      (module) => module.WFProcessPage
    ),
  },
  {
    id: 'workflow-print-templates',
    path: ROUTE_PATHS.WORKFLOW.PRINT_TEMPLATES,
    permission: PERMISSIONS.WF_PRINT_TEMPLATE_VIEW,
    component: lazyPage(
      () => import('@modules/workflow/report-designer/pages/ReportDesignerListPage'),
      (module) => module.ReportDesignerListPage
    ),
  },
  {
    id: 'workflow-generic-report',
    path: ROUTE_PATHS.WORKFLOW.GENERIC_REPORT,
    component: lazyPage(
      () => import('@modules/workflow/pages/WfGenericReportPage'),
      (module) => module.WfGenericReportPage
    ),
  },
  {
    id: 'process-builder',
    path: ROUTE_PATHS.PROCESS_BUILDER,
    component: lazyPage(
      () => import('@modules/process-builder/pages/ProcessBuilderPage'),
      (module) => module.ProcessBuilderPage
    ),
  },
  {
    id: 'process-builder-new',
    path: ROUTE_PATHS.PROCESS_BUILDER_NEW,
    component: lazyPage(
      () => import('@modules/process-builder/pages/ProcessBuilderPage'),
      (module) => module.ProcessBuilderPage
    ),
  },
  {
    id: 'workflow-categories',
    path: ROUTE_PATHS.WORKFLOW.CATEGORIES,
    permission: PERMISSIONS.WF_CATEGORY_VIEW,
    component: lazyPage(
      () => import('@modules/workflow/pages/WFCategoryPage'),
      (module) => module.WFCategoryPage
    ),
  },
  {
    id: 'workflow-activity-types',
    path: ROUTE_PATHS.WORKFLOW.ACTIVITY_TYPES,
    permission: PERMISSIONS.WF_ACTIVITY_TYPE_VIEW,
    component: lazyPage(
      () => import('@modules/workflow/pages/WfActivityTypesPage'),
      (module) => module.WfActivityTypesPage
    ),
  },
  {
    id: 'workflow-data-types',
    path: ROUTE_PATHS.WORKFLOW.DATA_TYPES,
    component: lazyPage(
      () => import('@modules/workflow/pages/WfDataTypesPage'),
      (module) => module.WfDataTypesPage
    ),
  },
  {
    id: 'workflow-controls',
    path: ROUTE_PATHS.WORKFLOW.CONTROLS,
    permission: PERMISSIONS.WF_CONTROL_VIEW,
    component: lazyPage(
      () => import('@modules/workflow/pages/WfControlsPage'),
      (module) => module.WfControlsPage
    ),
  },
  {
    id: 'workflow-priorities',
    path: ROUTE_PATHS.WORKFLOW.PRIORITIES,
    permission: PERMISSIONS.WF_PRIORITY_VIEW,
    component: lazyPage(
      () => import('@modules/workflow/pages/WfPrioritiesPage'),
      (module) => module.WfPrioritiesPage
    ),
  },
  {
    id: 'workflow-variables',
    path: ROUTE_PATHS.WORKFLOW.VARIABLES,
    permission: PERMISSIONS.WF_VARIABLE_VIEW,
    component: lazyPage(
      () => import('@modules/workflow/pages/WFVariablesPage'),
      (module) => module.WFVariablesPage
    ),
  },
  {
    id: 'workflow-steps',
    path: ROUTE_PATHS.WORKFLOW.STEPS,
    permission: PERMISSIONS.WF_STEP_VIEW,
    component: lazyPage(
      () => import('@modules/workflow/pages/WFStepsPage'),
      (module) => module.WFStepsPage
    ),
  },
  {
    id: 'workflow-activities',
    path: ROUTE_PATHS.WORKFLOW.ACTIVITIES,
    permission: PERMISSIONS.WF_ACTIVITY_VIEW,
    component: lazyPage(
      () => import('@modules/workflow/pages/WfActivitiesPage'),
      (module) => module.WfActivitiesPage
    ),
  },
  {
    id: 'workflow-performers',
    path: ROUTE_PATHS.WORKFLOW.PERFORMERS,
    permission: PERMISSIONS.WF_PERFORMER_VIEW,
    component: lazyPage(
      () => import('@modules/workflow/pages/WfPerformersPage'),
      (module) => module.WfPerformersPage
    ),
  },
  {
    id: 'legal-entities',
    path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.LEGAL_ENTITIES,
    permission: PERMISSIONS.LEGAL_ENTITY_VIEW,
    component: lazyPage(
      () => import('@modules/organization/pages/LegalEntityPage'),
      (module) => module.LegalEntityPage
    ),
  },
  {
    id: 'organization-units',
    path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.ORGANIZATION_UNITS,
    permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
    component: lazyPage(
      () => import('@modules/organization/pages/OrganizationUnitsPage'),
      (module) => module.OrganizationUnitsPage
    ),
  },
  {
    id: 'organizations',
    path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.ORGANIZATIONS,
    permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
    component: lazyPage(
      () => import('@modules/organization/pages/OrganizationPage'),
      (module) => module.OrganizationPage
    ),
  },
  {
    id: 'organization-roles',
    path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.ORGANIZATION_ROLES,
    permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
    component: lazyPage(
      () => import('@modules/organization/pages/OrganizationRolePage'),
      (module) => module.OrganizationRolePage
    ),
  },
  {
    id: 'organization-hierarchies',
    path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.ORGANIZATION_HIERARCHIES,
    permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
    component: lazyPage(
      () => import('@modules/organization/pages/OrganizationHierarchyNodePage'),
      (module) => module.OrganizationHierarchyNodePage
    ),
  },
  {
    id: 'organization-hierarchy-setup',
    path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.ORGANIZATION_HIERARCHY_SETUP,
    permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
    component: lazyPage(
      () => import('@modules/organization/pages/OrganizationHierarchyPage'),
      (module) => module.OrganizationHierarchyPage
    ),
  },
  {
    id: 'organization-hierarchy-nodes',
    path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.ORGANIZATION_HIERARCHY_NODES,
    permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
    component: lazyPage(
      () => import('@modules/organization/pages/OrganizationHierarchyNodePage'),
      (module) => module.OrganizationHierarchyNodePage
    ),
  },
  {
    id: 'hcm-positions',
    path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.HCM_POSITIONS,
    permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
    component: lazyPage(
      () => import('@modules/organization/pages/HcmPositionPage'),
      (module) => module.HcmPositionPage
    ),
  },
  {
    id: 'reporting-hierarchies',
    path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.REPORTING_HIERARCHIES,
    permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
    component: lazyPage(
      () => import('@modules/organization/pages/ReportingHierarchyPage'),
      (module) => module.ReportingHierarchyPage
    ),
  },
  {
    id: 'hcm-workers',
    path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.HCM_WORKERS,
    permission: PERMISSIONS.HCM_WORKER_VIEW,
    component: lazyPage(
      () => import('@modules/organization/pages/HcmWorkerPage'),
      (module) => module.HcmWorkerPage
    ),
  },
  {
    id: 'hcm-showrooms',
    path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.HCM_SHOWROOMS,
    permission: PERMISSIONS.HCM_SHOWROOM_VIEW,
    component: lazyPage(
      () => import('@modules/organization/pages/HcmShowroomPage'),
      (module) => module.HcmShowroomPage
    ),
  },
  {
    id: 'hcm-nationalities',
    path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.HCM_NATIONALITIES,
    permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
    component: lazyPage(
      () => import('@modules/organization/pages/HcmNationalityPage'),
      (module) => module.HcmNationalityPage
    ),
  },
  {
    id: 'hcm-occupations',
    path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.HCM_OCCUPATIONS,
    permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
    component: lazyPage(
      () => import('@modules/organization/pages/HcmOccupationPage'),
      (module) => module.HcmOccupationPage
    ),
  },
  {
    id: 'hcm-departments',
    path: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.HCM_DEPARTMENTS,
    permission: PERMISSIONS.ORGANIZATION_STRUCTURE_VIEW,
    component: lazyPage(
      () => import('@modules/organization/pages/HcmDepartmentPage'),
      (module) => module.HcmDepartmentPage
    ),
  },
  {
    id: 'application-settings',
    path: ROUTE_PATHS.SYSTEM_ADMINISTRATION.SETTINGS,
    permission: PERMISSIONS.SETTINGS_VIEW,
    component: lazyPage(
      () => import('@modules/administration/pages/ApplicationSettingsPage'),
      (module) => module.ApplicationSettingsPage
    ),
  },
  {
    id: 'system-number-sequences',
    path: ROUTE_PATHS.SYSTEM_ADMINISTRATION.NUMBER_SEQUENCES,
    permission: PERMISSIONS.NUMBER_SEQUENCE_VIEW,
    component: lazyPage(
      () => import('@modules/administration/pages/SysNumberSequencePage'),
      (module) => module.SysNumberSequencePage
    ),
  },
  {
    id: 'system-background-jobs',
    path: ROUTE_PATHS.SYSTEM_ADMINISTRATION.BACKGROUND_JOBS,
    permission: PERMISSIONS.BACKGROUND_JOB_VIEW,
    component: lazyPage(
      () => import('@modules/administration/pages/SysBackgroundJobPage'),
      (module) => module.SysBackgroundJobPage
    ),
  },
  {
    id: 'system-batch-groups',
    path: ROUTE_PATHS.SYSTEM_ADMINISTRATION.BATCH_GROUPS,
    permission: PERMISSIONS.BACKGROUND_JOB_VIEW,
    component: lazyPage(
      () => import('@modules/administration/pages/SysBackgroundJobGroupPage'),
      (module) => module.SysBackgroundJobGroupPage
    ),
  },
  {
    id: 'system-batch-job-active-periods',
    path: ROUTE_PATHS.SYSTEM_ADMINISTRATION.BATCH_JOB_ACTIVE_PERIODS,
    permission: PERMISSIONS.BACKGROUND_JOB_VIEW,
    component: lazyPage(
      () => import('@modules/administration/pages/BatchJobActivePeriodPage'),
      (module) => module.BatchJobActivePeriodPage
    ),
  },
  {
    id: 'system-background-job-history',
    path: ROUTE_PATHS.SYSTEM_ADMINISTRATION.BACKGROUND_JOB_HISTORY,
    permission: PERMISSIONS.BACKGROUND_JOB_VIEW,
    component: lazyPage(
      () => import('@modules/administration/pages/BatchJobHistoryPage'),
      (module) => module.BatchJobHistoryPage
    ),
  },
  {
    id: 'legacy-tax_authorities',
    path: LEGACY_TAX_ROUTE_PATHS.TAX_AUTHORITIES,
    permission: PERMISSIONS.TAX_AUTHORITY_VIEW,
    component: lazyPage(
      () => import('@modules/finance/tax/routes/LegacyTaxPageRedirect'),
      (module) => module.LegacyTaxPageRedirect
    ),
  },
  {
    id: 'legacy-tax_periods',
    path: LEGACY_TAX_ROUTE_PATHS.TAX_PERIODS,
    permission: PERMISSIONS.TAX_PERIOD_VIEW,
    component: lazyPage(
      () => import('@modules/finance/tax/routes/LegacyTaxPageRedirect'),
      (module) => module.LegacyTaxPageRedirect
    ),
  },
  {
    id: 'legacy-tax_codes',
    path: LEGACY_TAX_ROUTE_PATHS.TAX_CODES,
    permission: PERMISSIONS.TAX_CODE_VIEW,
    component: lazyPage(
      () => import('@modules/finance/tax/routes/LegacyTaxPageRedirect'),
      (module) => module.LegacyTaxPageRedirect
    ),
  },
  {
    id: 'legacy-tax_groups',
    path: LEGACY_TAX_ROUTE_PATHS.TAX_GROUPS,
    permission: PERMISSIONS.TAX_GROUP_VIEW,
    component: lazyPage(
      () => import('@modules/finance/tax/routes/LegacyTaxPageRedirect'),
      (module) => module.LegacyTaxPageRedirect
    ),
  },
  {
    id: 'legacy-tax_item_groups',
    path: LEGACY_TAX_ROUTE_PATHS.TAX_ITEM_GROUPS,
    permission: PERMISSIONS.TAX_ITEM_GROUP_VIEW,
    component: lazyPage(
      () => import('@modules/finance/tax/routes/LegacyTaxPageRedirect'),
      (module) => module.LegacyTaxPageRedirect
    ),
  },
] as const;

export const getPageDefinition = (path: string): AppPageDefinition | undefined =>
  APP_PAGE_DEFINITIONS.find((page) => page.path === path);

export const findPageDefinitionForPath = (pathname: string): AppPageDefinition | undefined =>
  APP_PAGE_DEFINITIONS.find((page) => matchPath({ path: page.path, end: true }, pathname));

export const getRoutePermission = (path?: string): PermissionCode | undefined =>
  path ? getPageDefinition(path)?.permission : undefined;
