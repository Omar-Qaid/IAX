import { ApiError } from '@core/api/apiError';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';
import type { Customer } from '@mocks/data/customers';

export interface CustomerLookupOption {
  value: string;
  label: string;
}

export interface CustomerGroupOption extends CustomerLookupOption {
  paymTermId: string;
  taxGroupId: string;
}

export interface CustomerSalesOrderDefaults {
  address: string;
  addresses: {
    id: string;
    address: string;
    primary: boolean;
    countryRegionId?: string;
    state?: string;
    city?: string;
    districtName?: string;
    street?: string;
    streetNumber?: string;
    zipCode?: string;
  }[];
  contacts: CustomerContact[];
}

export interface CustomerContact {
  number: string;
  type: string;
  primary: boolean;
}

export interface CustomerQuickCreateLookups {
  customerGroups: CustomerGroupOption[];
  salesTaxGroups: CustomerLookupOption[];
  currencies: CustomerLookupOption[];
  countryRegions: CustomerLookupOption[];
  paymentTerms: CustomerLookupOption[];
  paymentMethods: CustomerLookupOption[];
  deliveryTerms: CustomerLookupOption[];
  deliveryModes: CustomerLookupOption[];
  salesPools: CustomerLookupOption[];
  paymentSchedules: CustomerLookupOption[];
}

type LookupRow = Record<string, unknown>;

export interface CustomerQuickCreateInput {
  name: string;
  nameAlias?: string;
  custGroupId: string;
  currencyCode: string;
  custCategory?: string;
  paymTermId?: string;
  paymModeId?: string;
  dlvModeId?: string;
  taxGroupId?: string;
  vatNum?: string;
  countryRegionId?: string;
  street?: string;
  state?: string;
  city?: string;
  county?: string;
  building?: string;
  zipCode?: string;
  buildingComplement?: string;
  postBox?: string;
  memo?: string;
  invoiceAccount?: string;
  vendAccount?: string;
  inventSiteId?: string;
  inventLocationId?: string;
  salesPoolId?: string;
  cashDiscBaseDays?: number;
  useCashDisc?: number;
  inclTax?: number;
  blockFloorLimitUseInChannel?: number;
  prepaymentValue?: number;
  prePayType?: number;
  creditMax?: number;
  collectionLetterCode?: number;
  mandatoryCreditLimit?: number;
  blocked?: number;
  custExcludeCollectionFee?: number;
  custExcludeInterestCharges?: number;
}

export interface CustomerRecord extends Customer {
  recId: number;
  party: number;
  custCategory: string;
  paymTermId: string;
  paymModeId: string;
  dlvModeId: string;
  taxGroupId: string;
  vatNum: string;
  countryRegionId: string;
  memo?: string;
  invoiceAccount: string;
  vendAccount?: string;
  inventSiteId: string;
  inventLocationId: string;
  salesPoolId?: string;
  cashDiscBaseDays?: number;
  useCashDisc?: number;
  inclTax?: number;
  blockFloorLimitUseInChannel?: number;
  prepaymentValue?: number;
  prePayType?: number;
  creditMax?: number;
  collectionLetterCode?: number;
  mandatoryCreditLimit?: number;
  blocked?: number;
  custExcludeCollectionFee?: number;
  custExcludeInterestCharges?: number;
}

interface CustomerListDto {
  recId: number;
  party: number;
  accountNumber: string;
  name: string;
  nameAr?: string;
  customerGroupId: string;
  currencyCode: string;
  custCategory: string;
  paymTermId: string;
  paymModeId: string;
  dlvModeId: string;
  taxGroupId: string;
  vatNum: string;
  countryRegionId: string;
  memo?: string;
  phone?: string;
  invoiceAccount: string;
  vendAccount?: string;
  inventSiteId: string;
  inventLocationId: string;
  salesPoolId?: string;
  cashDiscBaseDays?: number;
  useCashDisc?: number;
  inclTax?: number;
  blockFloorLimitUseInChannel?: number;
  prepaymentValue?: number;
  prePayType?: number;
  creditMax?: number;
  collectionLetterCode?: number;
  mandatoryCreditLimit?: number;
  blocked?: number;
  custExcludeCollectionFee?: number;
  custExcludeInterestCharges?: number;

  status: string;
  createdAt: string;
}

const data = (response: ApiResponse<LookupRow[]>, name: string): LookupRow[] => {
  if (!response.success || !Array.isArray(response.data))
    throw new ApiError(
      response.message || `The ${name} lookup response did not contain data.`,
      500
    );
  return response.data;
};

const text = (row: LookupRow, key: string): string => String(row[key] ?? '').trim();
const options = (rows: LookupRow[], valueKey: string, labelKey: string): CustomerLookupOption[] =>
  rows
    .map((row) => {
      const value = text(row, valueKey);
      return { value, label: text(row, labelKey) || value };
    })
    .filter((option) => option.value);

const load = async (endpoint: string, name: string, signal?: AbortSignal): Promise<LookupRow[]> => {
  const response = await apiClient.get<ApiResponse<LookupRow[]>>(endpoint, { signal });
  return data(response.data, name);
};

const requireCustomerData = (
  response: ApiResponse<CustomerListDto[]>,
  name: string
): CustomerListDto[] => {
  if (!response.success || !Array.isArray(response.data))
    throw new ApiError(response.message || `The ${name} response did not contain data.`, 500);
  return response.data;
};

const toCustomer = (row: CustomerListDto): CustomerRecord => ({
  recId: row.recId,
  party: row.party,
  id: String(row.recId),
  accountNumber: row.accountNumber,
  name: row.name,
  nameAr: row.nameAr ?? '',
  customerGroupId: row.customerGroupId,
  currencyCode: row.currencyCode,
  custCategory: row.custCategory ?? '',
  paymTermId: row.paymTermId ?? '',
  paymModeId: row.paymModeId ?? '',
  dlvModeId: row.dlvModeId ?? '',
  taxGroupId: row.taxGroupId ?? '',
  vatNum: row.vatNum ?? '',
  countryRegionId: row.countryRegionId ?? '',
  memo: row.memo,
  phone: row.phone,
  invoiceAccount: row.invoiceAccount ?? '',
  vendAccount: row.vendAccount ?? '',
  inventSiteId: row.inventSiteId ?? '',
  inventLocationId: row.inventLocationId ?? '',
  salesPoolId: row.salesPoolId ?? '',
  cashDiscBaseDays: row.cashDiscBaseDays ?? 0,
  useCashDisc: row.useCashDisc ?? 0,
  inclTax: row.inclTax ?? 0,
  blockFloorLimitUseInChannel: row.blockFloorLimitUseInChannel ?? 0,
  prepaymentValue: row.prepaymentValue ?? 0,
  prePayType: row.prePayType ?? 0,
  creditMax: row.creditMax ?? 0,
  collectionLetterCode: row.collectionLetterCode ?? 0,
  mandatoryCreditLimit: row.mandatoryCreditLimit ?? 0,
  blocked: row.blocked ?? 0,
  custExcludeCollectionFee: row.custExcludeCollectionFee ?? 0,
  custExcludeInterestCharges: row.custExcludeInterestCharges ?? 0,

  status: row.status === 'blocked' ? 'blocked' : row.status === 'onHold' ? 'onHold' : 'active',
  createdAt: row.createdAt,
});

export const customerQuickCreateApi = {
  async groupFieldLookups(signal?: AbortSignal): Promise<{
    paymentTerms: CustomerLookupOption[];
    salesTaxGroups: CustomerLookupOption[];
  }> {
    const [terms, taxGroups] = await Promise.all([
      load('/v1/PaymTerm', 'payment terms', signal),
      load('/v1/TaxGroup', 'sales tax groups', signal),
    ]);
    return {
      paymentTerms: options(terms, 'paymTermId', 'description'),
      salesTaxGroups: options(taxGroups, 'taxGroup', 'taxGroupName'),
    };
  },

  async salesOrderDefaults(
    accountNumber: string,
    signal?: AbortSignal
  ): Promise<CustomerSalesOrderDefaults> {
    const response = await apiClient.get<ApiResponse<CustomerSalesOrderDefaults>>(
      `/v1/CustTable/${encodeURIComponent(accountNumber)}/sales-order-defaults`,
      { signal }
    );
    if (!response.data.success || !response.data.data)
      throw new ApiError(
        response.data.message || 'Customer sales order defaults could not be loaded.',
        500
      );
    return response.data.data;
  },

  async list(signal?: AbortSignal): Promise<CustomerRecord[]> {
    const response = await apiClient.get<ApiResponse<CustomerListDto[]>>('/v1/CustTable/list', {
      signal,
    });
    return requireCustomerData(response.data, 'customer list').map(toCustomer);
  },

  async create(input: CustomerQuickCreateInput): Promise<CustomerRecord> {
    const response = await apiClient.post<ApiResponse<CustomerListDto>>(
      '/v1/CustTable/quick-create',
      input
    );
    if (!response.data.success || !response.data.data)
      throw new ApiError(response.data.message || 'The customer could not be created.', 500);
    return toCustomer(response.data.data);
  },

  async update(record: CustomerRecord): Promise<CustomerRecord> {
    const input: CustomerQuickCreateInput = {
      name: record.name,
      nameAlias: record.nameAr,
      custGroupId: record.customerGroupId,
      currencyCode: record.currencyCode,
      custCategory: record.custCategory,
      paymTermId: record.paymTermId,
      paymModeId: record.paymModeId,
      dlvModeId: record.dlvModeId,
      taxGroupId: record.taxGroupId,
      vatNum: record.vatNum,
      countryRegionId: record.countryRegionId,
      memo: record.memo,
      invoiceAccount: record.invoiceAccount,
      vendAccount: record.vendAccount,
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
    };
    const response = await apiClient.put<ApiResponse<CustomerListDto>>(
      `/v1/CustTable/quick-update/${record.recId}`,
      input
    );
    if (!response.data.success || !response.data.data)
      throw new ApiError(response.data.message || 'The customer could not be updated.', 500);
    return toCustomer(response.data.data);
  },

  async remove(record: CustomerRecord): Promise<void> {
    const response = await apiClient.delete<ApiResponse<boolean>>(`/v1/CustTable/${record.recId}`);
    if (!response.data.success)
      throw new ApiError(response.data.message || 'The customer could not be deleted.', 500);
  },

  async lookups(signal?: AbortSignal): Promise<CustomerQuickCreateLookups> {
    const [
      groups,
      taxGroups,
      currencies,
      countries,
      terms,
      methods,
      deliveryTerms,
      deliveryModes,
      salesPools,
      paymentSchedules,
    ] = await Promise.all([
      load('/v1/CustGroup', 'customer groups', signal),
      load('/v1/TaxGroup', 'sales tax groups', signal),
      load('/v1/Currency', 'currencies', signal),
      load('/v1/CustTable/country-regions', 'country regions', signal),
      load('/v1/PaymTerm', 'payment terms', signal),
      load('/v1/CustPaymMode', 'payment methods', signal),
      load('/v1/DlvTerm', 'delivery terms', signal),
      load('/v1/DlvMode', 'delivery modes', signal),
      load('/v1/SalesPool', 'sales pools', signal),
      load('/v1/PaymSched', 'payment schedules', signal),
    ]);
    return {
      customerGroups: groups
        .map((group) => ({
          value: text(group, 'custGroupId'),
          label: text(group, 'name') || text(group, 'custGroupId'),
          paymTermId: text(group, 'paymTermId'),
          taxGroupId: text(group, 'taxGroupId'),
        }))
        .filter((group) => group.value),
      salesTaxGroups: options(taxGroups, 'taxGroup', 'taxGroupName'),
      currencies: options(currencies, 'currencyCode', 'txt'),
      countryRegions: countries
        .map((country) => ({
          value: text(country, 'countryRegionId'),
          label: [text(country, 'countryRegionId'), text(country, 'isoCode')]
            .filter(Boolean)
            .join(' - '),
        }))
        .filter((country) => country.value),
      paymentTerms: options(terms, 'paymTermId', 'description'),
      paymentMethods: options(methods, 'paymMode', 'name'),
      deliveryTerms: options(deliveryTerms, 'code', 'txt'),
      deliveryModes: options(deliveryModes, 'code', 'txt'),
      salesPools: options(salesPools, 'salesPoolId', 'name'),
      paymentSchedules: options(paymentSchedules, 'name', 'description'),
    };
  },
};
