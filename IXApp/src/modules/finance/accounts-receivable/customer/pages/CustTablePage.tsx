import { customerCreditSection } from '../components/customerCreditSection';
import { TAX_ROUTE_PATHS } from '@modules/finance/tax/routes/taxRoutePaths';
import { localizedName } from '@shared/utilities/localizedName';
import { useCompanyStore } from '@core/company/useCompanyStore';
import React from 'react';
import { Box, Typography, useMediaQuery, useTheme } from '@mui/material';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type {
  DetailSectionConfig,
  DetailValues,
  EnterpriseListDetailsConfig,
} from '@patterns/list-details/types';
import { CustOpenTrans } from '../../settlement/components/CustOpenTrans';
import { CustReturnOrderDialog } from '../../return-order/components/CustReturnOrderDialog';
import { ChangePartyAssociationDrawer } from '@modules/Shared/components/change-party-association/ChangePartyAssociationDrawer';
import { SalesOrderQuickCreate } from '../../sales-order/components/SalesOrderQuickCreate';
import { buildCustomerCommands } from '../components/customerCommands';
import { useAuth } from '@core/auth/useAuth';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { PERMISSIONS } from '@core/permissions/permissions';
import { customerQuickCreateApi, type CustomerRecord } from '../api/customerQuickCreateApi';
import { useNavigate, useParams } from 'react-router-dom';
import {
  PartyPostalAddressPanel,
  PartyElectronicAddressPanel,
} from '@modules/Shared/components/logistics/PartyLogisticsPanels';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { CustomerLookupOption } from '../api/customerQuickCreateApi';
import { salesOrderLinesApi } from '../../sales-order/api/salesOrderLinesApi';
import { ACCOUNTS_RECEIVABLE_ROUTE_PATHS } from '../../routes/accountsReceivableRoutePaths';
import { FOUNDATION_ROUTE_PATHS } from '@modules/finance/foundation/routes/foundationRoutePaths';
import { INVENTORY_ROUTE_PATHS } from '@modules/finance/inventory/routes/inventoryRoutePaths';
import { salesOrderQueryKeys } from '../../queries/accountsReceivableQueryKeys';

const includingSelected = (
  options: CustomerLookupOption[],
  selected: string
): CustomerLookupOption[] =>
  selected && !options.some((option) => option.value === selected)
    ? [{ value: selected, label: selected }, ...options]
    : options;

const emptyCustomer = (): CustomerRecord => ({
  id: `new-${crypto.randomUUID()}`,
  recId: 0,
  party: 0,
  accountNumber: '—',
  name: '',
  nameAr: '',
  customerGroupId: '',
  currencyCode: 'SAR',
  custCategory: '',
  paymTermId: '',
  paymModeId: '',
  vendAccount: '',
  dlvModeId: '',
  taxGroupId: '',
  vatNum: '',
  countryRegionId: '',
  invoiceAccount: '',
  inventSiteId: '',
  inventLocationId: '',
  memo: '',
  salesPoolId: '',
  cashDiscBaseDays: 0,
  useCashDisc: 0,
  inclTax: 0,
  blockFloorLimitUseInChannel: 0,
  prepaymentValue: 0,
  prePayType: 0,
  status: 'active',
  createdAt: new Date().toISOString(),
});

const createCustomer = (record: CustomerRecord) =>
  customerQuickCreateApi.create({
    name: record.name,
    nameAlias: record.nameAr,
    custGroupId: record.customerGroupId,
    currencyCode: record.currencyCode,
    custCategory: record.custCategory,
    paymTermId: record.paymTermId,
    paymModeId: record.paymModeId,
    vendAccount: record.vendAccount ?? '',
    dlvModeId: record.dlvModeId,
    taxGroupId: record.taxGroupId,
    vatNum: record.vatNum,
    countryRegionId: record.countryRegionId,
    memo: record.memo,
    invoiceAccount: record.invoiceAccount,
    inventSiteId: record.inventSiteId,
    inventLocationId: record.inventLocationId,
    salesPoolId: record.salesPoolId,
    cashDiscBaseDays: record.cashDiscBaseDays,
    useCashDisc: record.useCashDisc,
    inclTax: record.inclTax,
    blockFloorLimitUseInChannel: record.blockFloorLimitUseInChannel,
    prepaymentValue: record.prepaymentValue,
    prePayType: record.prePayType,
    creditMax: record.creditMax,
    mandatoryCreditLimit: record.mandatoryCreditLimit,
    blocked: record.blocked,
    custExcludeCollectionFee: record.custExcludeCollectionFee,
    custExcludeInterestCharges: record.custExcludeInterestCharges,
  });

export function CustTablePage(): React.ReactElement {
  const [operation, setOperation] = React.useState<CustomerOperation | null>(null);
  const compactViewport = useMediaQuery(useTheme().breakpoints.down('md'));
  const company = useCompanyStore((state) => state.currentCompany);
  const { t, isRtl } = useAppTranslation();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const contactAnchor = React.useRef<HTMLDivElement>(null);
  const [contactsExpanded, setContactsExpanded] = React.useState(true);
  const showContacts = () => {
    setContactsExpanded(true);
    requestAnimationFrame(() => {
      contactAnchor.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      contactAnchor.current?.focus({ preventScroll: true });
    });
  };
  const { customerId } = useParams<{ customerId: string }>();
  const queryClient = useQueryClient();
  const [settlementCustomer, setSettlementCustomer] = React.useState<{
    company: string;
    record: CustomerRecord;
  } | null>(null);
  React.useEffect(() => setSettlementCustomer(null), [company]);
  const [returnCustomer, setReturnCustomer] = React.useState<{
    company: string;
    record: CustomerRecord;
  } | null>(null);
  React.useEffect(() => setReturnCustomer(null), [company]);
  const [partyAssociationCustomer, setPartyAssociationCustomer] = React.useState<{
    company: string;
    record: CustomerRecord;
  } | null>(null);
  React.useEffect(() => setPartyAssociationCustomer(null), [company]);
  const [newOrderCustomer, setNewOrderCustomer] = React.useState<CustomerRecord | null>(null);
  React.useEffect(() => {
    setNewOrderCustomer(null);
  }, [company]);
  const lookupsQuery = useQuery({
    queryKey: ['accounts-receivable', 'customer-quick-create', 'lookups', company],
    queryFn: ({ signal }) => customerQuickCreateApi.lookups(signal),
    staleTime: 5 * 60 * 1000,
  });
  const lookups = lookupsQuery.data;
  const customersQuery = useQuery({
    queryKey: ['accounts-receivable', 'customers', company],
    queryFn: ({ signal }) => customerQuickCreateApi.list(signal),
    staleTime: 5 * 60 * 1000,
  });
  const dimensionsQuery = useQuery({
    queryKey: salesOrderQueryKeys.lookup(company, 'inventory-dimensions'),
    queryFn: ({ signal }) => salesOrderLinesApi.inventoryDimensions(signal),
    staleTime: 5 * 60 * 1000,
  });
  const choices = (options: CustomerLookupOption[] | undefined, selected: string) =>
    includingSelected(options ?? [], selected);
  const sections = ({
    record,
    editing,
  }: {
    record: CustomerRecord;
    editing: boolean;
  }): DetailSectionConfig[] => [
    {
      id: 'general',
      title: t('common.general', 'General'),
      // D365 shows the customer group, sales tax group, terms and method of payment on the heading.
      summaryItems: [
        { id: 'customerGroupId', label: t('fields.customerGroup'), value: record.customerGroupId },
        { id: 'taxGroupId', label: t('fields.salesTaxGroup'), value: record.taxGroupId },
        { id: 'paymTermId', label: t('fields.termsOfPayment'), value: record.paymTermId },
        {
          id: 'paymModeId',
          label: t('customerQuickCreate.fields.paymentMethod'),
          value: record.paymModeId,
        },
      ].map((item) => ({ ...item, value: item.value || '--', accent: Boolean(item.value) })),
      gridTemplateColumns: 'repeat(5, minmax(150px, 1fr))',
      groups: [
        {
          id: 'customer',
          title: t('customerCommands.customer', 'Customer'),
          fields: [
            { name: 'accountNumber', label: t('fields.account'), type: 'display' },
            {
              name: 'custCategory',
              label: t('customerQuickCreate.fields.category'),
              type: 'select',
              options: choices(
                [
                  { value: 'retail', label: t('customerQuickCreate.options.retail') },
                  { value: 'wholesale', label: t('customerQuickCreate.options.wholesale') },
                ],
                record.custCategory
              ),
            },
            { name: 'name', label: t('fields.customerName') },
            { name: 'nameAr', label: t('fields.arabicName') },
          ],
        },
        {
          id: 'classification',
          fields: [
            {
              name: 'customerGroupId',
              label: t('fields.customerGroup'),
              type: 'select',
              masterRoute: ACCOUNTS_RECEIVABLE_ROUTE_PATHS.CUSTOMER_GROUPS,
              options: choices(lookups?.customerGroups, record.customerGroupId),
            },
            {
              name: 'currencyCode',
              label: t('fields.currency'),
              type: 'select',
              masterRoute: FOUNDATION_ROUTE_PATHS.CURRENCIES,
              options: choices(lookups?.currencies, record.currencyCode),
            },
          ],
        },
        {
          id: 'taxPayment',
          title: 'Sales tax',
          fields: [
            { name: 'vatNum', label: t('customerQuickCreate.fields.vatNumber') },
            {
              name: 'taxGroupId',
              label: t('fields.salesTaxGroup'),
              type: 'select',
              masterRoute: TAX_ROUTE_PATHS.TAX_GROUPS,
              options: choices(lookups?.salesTaxGroups, record.taxGroupId),
            },
            {
              name: 'paymTermId',
              label: t('fields.termsOfPayment'),
              type: 'select',
              masterRoute: ACCOUNTS_RECEIVABLE_ROUTE_PATHS.CUSTOMER_PAYMENT_TERMS,
              options: choices(lookups?.paymentTerms, record.paymTermId),
            },
            {
              name: 'paymModeId',
              label: t('customerQuickCreate.fields.paymentMethod'),
              type: 'select',
              masterRoute: ACCOUNTS_RECEIVABLE_ROUTE_PATHS.CUSTOMER_PAYMENT_METHODS,
              options: choices(lookups?.paymentMethods, record.paymModeId),
            },
            {
              // D365 CustTable.VendAccount: where Reimbursement transfers the credit balance.
              name: 'vendAccount',
              label: 'Vendor account',
              type: 'text',
            },
          ],
        },
        {
          id: 'organization',
          title: t('customerQuickCreate.options.organization'),
          fields: [
            {
              name: 'countryRegionId',
              previewEntity: 'referenceOption',
              label: t('customerQuickCreate.fields.country'),
              type: 'select',
              options: choices(lookups?.countryRegions, record.countryRegionId),
            },
            {
              name: 'dlvModeId',
              previewEntity: 'dlvMode',
              label: t('customerQuickCreate.fields.deliveryMode'),
              type: 'select',
              options: choices(lookups?.deliveryModes, record.dlvModeId),
            },
          ],
        },
        {
          id: 'other',
          title: t('common.information'),
          fields: [
            {
              name: 'memo',
              label: t('customerQuickCreate.fields.notes'),
              multiline: true,
              rows: 3,
            },
          ],
        },
      ],
    },
    {
      id: 'addresses',
      title: t('customerDetails.sections.addresses', 'Addresses'),
      minHeight: 145,
      content: (
        <PartyPostalAddressPanel
          partyId={record.party}
          editing={editing}
          storageKey="accounts-receivable.customer.addresses"
        />
      ),
    },
    {
      id: 'contacts',
      title: t('customerDetails.sections.contacts', 'Contact information'),
      minHeight: 145,
      expanded: contactsExpanded,
      onExpandedChange: setContactsExpanded,
      content: (
        <Box ref={contactAnchor} tabIndex={-1}>
          <PartyElectronicAddressPanel
            partyId={record.party}
            editing={editing}
            storageKey="accounts-receivable.customer.contacts"
          />
        </Box>
      ),
    },
    {
      id: 'miscellaneous',
      title: t('customerDetails.sections.miscellaneous', 'Miscellaneous details'),
      groups: [
        { id: 'status', fields: [{ name: 'status', label: t('common.status'), type: 'display' }] },
      ],
    },
    customerCreditSection(t, record),
    {
      id: 'sales-order-defaults',
      title: 'Sales order defaults',
      gridTemplateColumns: 'repeat(5, minmax(150px, 1fr))',
      groups: [
        {
          id: 'salesOrder',
          title: 'Sales order',
          fields: [
            {
              name: 'inventSiteId',
              label: 'Site',
              type: 'select',
              masterRoute: INVENTORY_ROUTE_PATHS.SITES,
              options: choices(
                dimensionsQuery.data?.sites.map((site) => ({
                  value: site.id,
                  label: `${site.code} - ${site.name}`,
                })),
                record.inventSiteId
              ),
            },
            {
              name: 'inventLocationId',
              label: 'Warehouse',
              type: 'select',
              masterRoute: INVENTORY_ROUTE_PATHS.WAREHOUSES,
              options: choices(
                dimensionsQuery.data?.warehouses
                  .filter(
                    (warehouse) => !record.inventSiteId || warehouse.siteId === record.inventSiteId
                  )
                  .map((warehouse) => ({
                    value: warehouse.id,
                    label: `${warehouse.code} - ${warehouse.name}`,
                  })),
                record.inventLocationId
              ),
            },
          ],
        },
        {
          id: 'salesOrderPool',
          fields: [
            {
              name: 'salesPoolId',
              previewEntity: 'referenceOption',
              label: 'Sales order pool',
              type: 'select',
              options: choices(lookups?.salesPools, record.salesPoolId ?? ''),
            },
            {
              name: 'invoiceAccount',
              label: 'Invoice account',
              type: 'select',
              masterRoute: ACCOUNTS_RECEIVABLE_ROUTE_PATHS.CUSTOMERS,
              options: choices(
                customersQuery.data?.map((customer) => ({
                  value: customer.accountNumber,
                  label: `${customer.accountNumber} - ${localizedName({ name: customer.name, nameAlias: customer.nameAr }, isRtl)}`,
                })),
                record.invoiceAccount
              ),
            },
          ],
        },
      ],
    },
    {
      id: 'payment-defaults',
      title: 'Payment defaults',
      gridTemplateColumns: 'repeat(5, minmax(150px, 1fr))',
      groups: [
        {
          id: 'payment',
          title: 'Payment',
          fields: [
            {
              name: 'paymTermId',
              label: 'Terms of payment',
              type: 'select',
              masterRoute: ACCOUNTS_RECEIVABLE_ROUTE_PATHS.CUSTOMER_PAYMENT_TERMS,
              options: choices(lookups?.paymentTerms, record.paymTermId),
            },
            {
              name: 'paymModeId',
              label: 'Method of payment',
              type: 'select',
              masterRoute: ACCOUNTS_RECEIVABLE_ROUTE_PATHS.CUSTOMER_PAYMENT_METHODS,
              options: choices(lookups?.paymentMethods, record.paymModeId),
            },
          ],
        },
        {
          id: 'paymentTerms',
          fields: [
            {
              name: 'blockFloorLimitUseInChannel',
              label: 'Block floor limit use in Channel',
              type: 'boolean',
            },
          ],
        },
        {
          id: 'prepayment',
          title: 'Prepayment',
          fields: [{ name: 'prepaymentValue', label: 'Prepayment value', type: 'number' }],
        },
      ],
    },
  ];

  const config: EnterpriseListDetailsConfig<CustomerRecord> = {
    recordTableName: 'CustTable',
    dataSource: {
      type: 'remote',
      key: `accounts-receivable-customer-details:${company}:${customerId ?? ''}`,
      load: async (signal) => {
        const records = await customerQuickCreateApi.list(signal);
        if (!customerId) return records;
        if (!records.some((record) => record.id === customerId))
          throw new Error(t('messages.customerNotFound', 'Customer not found.'));
        return [...records].sort(
          (left, right) => Number(right.id === customerId) - Number(left.id === customerId)
        );
      },
      create: createCustomer,
      update: async (record) => {
        const updated = await customerQuickCreateApi.update(record);
        await queryClient.invalidateQueries({ queryKey: ['accounts-receivable', 'customers'] });
        return updated;
      },
      delete: customerQuickCreateApi.remove,
    },
    createRecord: emptyCustomer,
    getPrimaryText: (record) =>
      localizedName({ name: record.name, nameAlias: record.nameAr }, isRtl),
    getSecondaryText: (record) => record.accountNumber,
    matchesSearch: (record, query) =>
      `${record.accountNumber} ${record.name} ${record.nameAr ?? ''}`
        .toLocaleLowerCase()
        .includes(query.toLocaleLowerCase()),
    getValues: (record): DetailValues => ({
      accountNumber: record.accountNumber,
      name: record.name,
      nameAr: record.nameAr ?? '',
      customerGroupId: record.customerGroupId,
      currencyCode: record.currencyCode,
      custCategory: record.custCategory,
      paymTermId: record.paymTermId,
      paymModeId: record.paymModeId,
      vendAccount: record.vendAccount ?? '',
      dlvModeId: record.dlvModeId,
      taxGroupId: record.taxGroupId,
      vatNum: record.vatNum,
      countryRegionId: record.countryRegionId,
      memo: record.memo ?? '',
      status: record.status,
      invoiceAccount: record.invoiceAccount,
      inventSiteId: record.inventSiteId,
      inventLocationId: record.inventLocationId,
      salesPoolId: record.salesPoolId ?? '',
      cashDiscBaseDays: record.cashDiscBaseDays ?? 0,
      blockFloorLimitUseInChannel: Boolean(record.blockFloorLimitUseInChannel),
      prepaymentValue: record.prepaymentValue ?? 0,
      creditMax: record.creditMax ?? 0,
      collectionLetterCode: record.collectionLetterCode ?? 0,
      mandatoryCreditLimit: Boolean(record.mandatoryCreditLimit),
      blocked: record.blocked ?? 0,
      custExcludeCollectionFee: Boolean(record.custExcludeCollectionFee),
      custExcludeInterestCharges: Boolean(record.custExcludeInterestCharges),
    }),
    setValues: (record, values) => ({
      ...record,
      name: String(values.name),
      nameAr: String(values.nameAr),
      customerGroupId: String(values.customerGroupId),
      currencyCode: String(values.currencyCode),
      custCategory: String(values.custCategory),
      paymTermId: String(values.paymTermId),
      paymModeId: String(values.paymModeId),
      vendAccount: String(values.vendAccount ?? '').trim(),
      dlvModeId: String(values.dlvModeId),
      taxGroupId: String(values.taxGroupId),
      vatNum: String(values.vatNum),
      countryRegionId: String(values.countryRegionId),
      memo: String(values.memo),
      invoiceAccount: String(values.invoiceAccount ?? ''),
      inventSiteId: String(values.inventSiteId ?? ''),
      inventLocationId:
        String(values.inventSiteId ?? '') !== record.inventSiteId &&
        !dimensionsQuery.data?.warehouses.some(
          (warehouse) =>
            warehouse.id === String(values.inventLocationId ?? '') &&
            warehouse.siteId === String(values.inventSiteId ?? '')
        )
          ? ''
          : String(values.inventLocationId ?? ''),
      salesPoolId: String(values.salesPoolId ?? ''),
      cashDiscBaseDays: Number(values.cashDiscBaseDays ?? 0),
      blockFloorLimitUseInChannel: Number(Boolean(values.blockFloorLimitUseInChannel)),
      prepaymentValue: Number(values.prepaymentValue ?? 0),
      creditMax: Number(values.creditMax ?? 0),
      mandatoryCreditLimit: Number(Boolean(values.mandatoryCreditLimit)),
      blocked: Number(values.blocked ?? 0),
      custExcludeCollectionFee: Number(Boolean(values.custExcludeCollectionFee)),
      custExcludeInterestCharges: Number(Boolean(values.custExcludeInterestCharges)),
    }),
    subtitle: t('nav.allCustomers', 'All customers'),
    recordTitle: (record) =>
      `${record.accountNumber} : ${localizedName({ name: record.name, nameAlias: record.nameAr }, isRtl)}`,
    headerFields: [],
    sections,
    commands: (record) =>
      buildCustomerCommands(record, {
        t: (key, fallback) => t(key, fallback ?? key),
        hasPermission,
        navigate,
        onUndoSettlement: (record) =>
          setOperation({ company, accountNum: record.accountNumber, action: 'undo' }),
        onRefund: (record) =>
          setOperation({ company, accountNum: record.accountNumber, action: 'refund' }),
        onContacts: showContacts,
        onNewSalesOrder: setNewOrderCustomer,
        onReturnOrder: (customer) => setReturnCustomer({ company, record: customer }),
        onSettleTransactions: (customer) => setSettlementCustomer({ company, record: customer }),
        onPaymentJournal: () =>
          navigate(ACCOUNTS_RECEIVABLE_ROUTE_PATHS.LEDGER_JOURNAL_LIST_CUST_PAYM),
        onChangePartyAssociation: (customer) =>
          setPartyAssociationCustomer({ company, record: customer }),
      }),
    permissions: {
      view: PERMISSIONS.CUSTOMER_VIEW,
      create: PERMISSIONS.CUSTOMER_CREATE,
      edit: PERMISSIONS.CUSTOMER_UPDATE,
      delete: PERMISSIONS.CUSTOMER_DELETE,
    },
    validate: (record) => ({
      ...(!record.name.trim()
        ? { name: t('validation.required', { field: t('fields.customerName') }) }
        : {}),
      ...(!record.customerGroupId.trim()
        ? { customerGroupId: t('validation.required', { field: t('fields.customerGroup') }) }
        : {}),
    }),
    advancedFilter: {
      title: t('filters.title'),
      fieldLabel: t('fields.account'),
      fields: [
        {
          id: 'accountNumber',
          label: t('fields.account'),
          getValue: (record) => record.accountNumber,
        },
        { id: 'name', label: t('fields.customerName'), getValue: (record) => record.name },
        { id: 'nameAr', label: t('fields.arabicName'), getValue: (record) => record.nameAr ?? '' },
        {
          id: 'customerGroupId',
          label: t('fields.customerGroup'),
          getValue: (record) => record.customerGroupId,
        },
        {
          id: 'currencyCode',
          label: t('fields.currency'),
          getValue: (record) => record.currencyCode,
        },
        {
          id: 'countryRegionId',
          label: t('customerQuickCreate.fields.country'),
          getValue: (record) => record.countryRegionId,
        },
      ],
      getValue: (record) => record.accountNumber,
      matches: (record, value) =>
        `${record.accountNumber} ${record.name} ${record.nameAr ?? ''} ${record.customerGroupId} ${record.currencyCode} ${record.countryRegionId}`
          .toLocaleLowerCase()
          .includes(value.trim().toLocaleLowerCase()),
    },
    relatedInformation: {
      title: t('relatedInformation.title'),
      sections: (record) => [
        {
          id: 'statistics',
          label: t('relatedInformation.statistics'),
          content: (
            <RelatedValue
              value={
                record
                  ? [record.accountNumber, record.currencyCode, record.customerGroupId]
                      .filter(Boolean)
                      .join(' · ')
                  : ''
              }
              empty={t('relatedInformation.selectCustomer')}
            />
          ),
        },
      ],
    },
    showInformation: true,
    presentation: {
      mode: 'list',
      listInitiallyVisible: !customerId || !compactViewport,
      listWidth: 232,
      listMinWidth: 200,
      listMaxWidth: 360,
      listResizable: true,
    },
  };

  return (
    <ListDetailsPage
      key={`${company}:${customerId ?? ''}`}
      variant="enterprise"
      title={t('pages.customers.title')}
      config={config}
      dialogs={
        <>
          <CustomerOperationDrawer operation={operation} onClose={() => setOperation(null)} />
          {settlementCustomer?.company === company && (
            <CustOpenTrans
              open
              accountNum={settlementCustomer.record.accountNumber}
              customerName={localizedName(
                {
                  name: settlementCustomer.record.name,
                  nameAlias: settlementCustomer.record.nameAr,
                },
                isRtl
              )}
              onClose={() => setSettlementCustomer(null)}
            />
          )}
          {returnCustomer?.company === company && (
            <CustReturnOrderDialog
              open
              custAccount={returnCustomer.record.accountNumber}
              customerName={localizedName(
                {
                  name: returnCustomer.record.name,
                  nameAlias: returnCustomer.record.nameAr,
                },
                isRtl
              )}
              canPost={hasPermission(PERMISSIONS.RETURN_ORDER_POST)}
              onClose={() => setReturnCustomer(null)}
            />
          )}
          {partyAssociationCustomer?.company === company && (
            <ChangePartyAssociationDrawer
              open
              role="customer"
              accountNum={partyAssociationCustomer.record.accountNumber}
              canEdit={hasPermission(PERMISSIONS.CUSTOMER_UPDATE)}
              onClose={() => setPartyAssociationCustomer(null)}
            />
          )}
          <SalesOrderQuickCreate
            key={company}
            open={Boolean(newOrderCustomer)}
            initialCustomer={newOrderCustomer ?? undefined}
            onClose={() => setNewOrderCustomer(null)}
            onSave={async (order) => {
              setNewOrderCustomer(null);
              await queryClient.invalidateQueries({
                queryKey: salesOrderQueryKeys.list(company),
              });
              if (hasPermission(PERMISSIONS.SALES_ORDER_VIEW))
                navigate(ACCOUNTS_RECEIVABLE_ROUTE_PATHS.salesOrder(order.id));
            }}
          />
        </>
      }
    />
  );
}

function RelatedValue({
  value,
  empty,
}: {
  value?: string | null;
  empty: string;
}): React.ReactElement {
  return (
    <Typography
      sx={{
        fontSize: '0.75rem',
        color: value ? 'text.primary' : 'text.secondary',
        whiteSpace: 'pre-line',
      }}
    >
      {value || empty}
    </Typography>
  );
}
import {
  CustomerOperationDrawer,
  type CustomerOperation,
} from '../components/CustomerOperationDrawer';
