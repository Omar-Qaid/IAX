import { apiDataRequirer } from '@core/api/apiResponseData';
import { ApiError } from '@core/api/apiError';
import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';

export interface ReleasedProductRecord {
  id: string;
  itemNumber: string;
  name: string;
  nameAliasLocalized: string;
  nameAlias: string;
  productType: string;
  productSubtype: string;
  salesPrice: number;
  purchasePrice: number;
  salesPriceQuantity: number;
  purchasePriceQuantity: number;
  salesTaxItemGroupId: string;
  purchaseTaxItemGroupId: string;
  /** D365 sales line / multiline discount group and total discount (InventTableModule, sales). */
  salesLineDiscountGroup: string;
  salesMultilineDiscountGroup: string;
  salesTotalDiscount: boolean;
  costPrice: number;
  itemGroupId: string;
  modelGroupId: string;
  storageDimensionGroupId: string;
  trackingDimensionGroupId: string;
  inventoryUnit: string;
  purchaseUnit: string;
  salesUnit: string;
  purchaseToInventoryFactor: number;
  salesToInventoryFactor: number;
  defaultOrderSettings: ReleasedProductDefaultOrderSettings;
}

export interface ReleasedProductGroupAssignment {
  itemGroupId: string;
  modelGroupId: string;
  storageDimensionGroupId: string;
  trackingDimensionGroupId: string;
}
export interface ReleasedProductUnitAssignment {
  inventoryUnit: string;
  purchaseUnit: string;
  salesUnit: string;
  groups?: ReleasedProductGroupAssignment;
  purchaseToInventoryFactor: number;
  salesToInventoryFactor: number;
  commercial?: ReleasedProductCommercialAssignment;
  defaultOrderSettings?: ReleasedProductDefaultOrderSettings;
}
export interface ReleasedProductCommercialAssignment {
  purchasePrice: number;
  purchasePriceQuantity: number;
  purchaseTaxItemGroupId: string;
  salesPrice: number;
  salesPriceQuantity: number;
  salesTaxItemGroupId: string;
  salesLineDiscountGroup?: string;
  salesMultilineDiscountGroup?: string;
  salesTotalDiscount?: boolean;
}

export interface CreateSharedProductInput {
  productNumber: string;
  searchName: string;
  name: string;
  description: string;
  languageId: string;
  productType: 'Item' | 'Service';
}

export interface ReleaseProductInput {
  productId: string;
  itemNumber: string;
  nameAlias: string;
}

export interface ConfigureReleasedProductInput {
  inventoryUnit: string;
  purchaseUnit: string;
  salesUnit: string;
  purchaseToInventoryFactor: number;
  salesToInventoryFactor: number;
  inventoryPrice: number;
  purchasePrice: number;
  salesPrice: number;
  priceUnit: number;
  purchaseTaxItemGroupId: string;
  salesTaxItemGroupId: string;
  itemGroupId: string;
  modelGroupId: string;
  storageDimensionGroupId: string;
  trackingDimensionGroupId: string;
  defaultOrderSettings?: ReleasedProductDefaultOrderSettings;
}

export interface ReleasedProductOrderModuleSettings {
  siteId: string;
  warehouseId: string;
  standardQuantity: number;
  minimumQuantity: number;
  maximumQuantity: number;
  multipleQuantity: number;
  leadTimeDays: number;
  stopped: boolean;
  /** D365 mandatory site / warehouse (sales lines must use the default). */
  mandatorySite?: boolean;
  mandatoryWarehouse?: boolean;
}
export interface ReleasedProductDefaultOrderSettings {
  defaultOrderType: number;
  purchase: ReleasedProductOrderModuleSettings;
  sales: ReleasedProductOrderModuleSettings;
  inventory: ReleasedProductOrderModuleSettings;
}

export interface ReleasedProductValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}
export interface ReleasedProductLookupOption {
  value: string;
  label: string;
}
export interface ReleasedProductLookups {
  units: ReleasedProductLookupOption[];
  itemGroups: ReleasedProductLookupOption[];
  modelGroups: ReleasedProductLookupOption[];
  storageDimensionGroups: ReleasedProductLookupOption[];
  trackingDimensionGroups: ReleasedProductLookupOption[];
  taxItemGroups: ReleasedProductLookupOption[];
  sites: ReleasedProductLookupOption[];
  warehouses: ReleasedProductLookupOption[];
}
export interface CreateReleasedProductInput {
  productNumber: string;
  name: string;
  nameAlias: string;
  searchName: string;
  itemNumber: string;
  itemNameAlias: string;
  productType: 'Item' | 'Service';
  configuration?: ConfigureReleasedProductInput;
}
export interface ReleaseCompanyRecord {
  id: string;
  code: string;
  name: string;
  nameAlias: string;
}

export interface ItemBarcodeInput {
  itemBarcode: string;
  unitId: string;
  qty: number;
  description: string;
  inventDimId: string;
  useForInput: boolean;
  useForPrinting: boolean;
  blocked: boolean;
}
export interface ItemBarcodeRecord extends ItemBarcodeInput {
  recId: number;
  itemId: string;
}

const endpoint = '/v1/InventTable/released-products';
const requireData = apiDataRequirer({ status: 400 });

export const releasedProductApi = {
  async barcodes(id: string, signal?: AbortSignal): Promise<ItemBarcodeRecord[]> {
    const response = await apiClient.get<ApiResponse<ItemBarcodeRecord[]>>(
      `${endpoint}/${encodeURIComponent(id)}/barcodes`,
      { signal }
    );
    return requireData.array(response.data, 'Barcodes could not be loaded.');
  },
  async createBarcode(id: string, input: ItemBarcodeInput): Promise<ItemBarcodeRecord> {
    const response = await apiClient.post<ApiResponse<ItemBarcodeRecord>>(
      `${endpoint}/${encodeURIComponent(id)}/barcodes`,
      input
    );
    return requireData(response.data, 'Barcode could not be created.');
  },
  async updateBarcode(
    id: string,
    recId: number,
    input: ItemBarcodeInput
  ): Promise<ItemBarcodeRecord> {
    const response = await apiClient.put<ApiResponse<ItemBarcodeRecord>>(
      `${endpoint}/${encodeURIComponent(id)}/barcodes/${recId}`,
      input
    );
    return requireData(response.data, 'Barcode could not be updated.');
  },
  async deleteBarcode(id: string, recId: number): Promise<void> {
    const response = await apiClient.delete<ApiResponse<boolean>>(
      `${endpoint}/${encodeURIComponent(id)}/barcodes/${recId}`
    );
    if (!response.data.success || response.data.data !== true)
      throw new ApiError(response.data.message || 'Barcode could not be deleted.', 400);
  },
  async list(signal?: AbortSignal): Promise<ReleasedProductRecord[]> {
    const response = await apiClient.get<ApiResponse<ReleasedProductRecord[]>>(endpoint, {
      signal,
    });
    return requireData.array(
      response.data,
      'The released products response did not contain data.',
      { status: 500 }
    );
  },
  async lookups(signal?: AbortSignal): Promise<ReleasedProductLookups> {
    const response = await apiClient.get<ApiResponse<ReleasedProductLookups>>(
      `${endpoint}/lookups`,
      { signal }
    );
    return requireData(response.data, 'Released product lookups could not be loaded.');
  },
  async create(input: CreateReleasedProductInput): Promise<ReleasedProductRecord> {
    const response = await apiClient.post<ApiResponse<ReleasedProductRecord>>(
      `${endpoint}/create`,
      input
    );
    return requireData(response.data, 'The released product could not be created.');
  },

  async createShared(input: CreateSharedProductInput): Promise<ReleasedProductRecord> {
    const response = await apiClient.post<ApiResponse<ReleasedProductRecord>>(
      `${endpoint}/shared-products`,
      input
    );
    return requireData(response.data, 'The product could not be created.');
  },

  async release(input: ReleaseProductInput): Promise<ReleasedProductRecord> {
    const response = await apiClient.post<ApiResponse<ReleasedProductRecord>>(
      `${endpoint}/release`,
      input
    );
    return requireData(response.data, 'The product could not be released.');
  },
  async releaseToCompany(
    input: ReleaseProductInput,
    company: string
  ): Promise<ReleasedProductRecord> {
    const response = await apiClient.post<ApiResponse<ReleasedProductRecord>>(
      `${endpoint}/release`,
      input,
      { headers: { 'X-Company': company } }
    );
    return requireData(response.data, 'The product could not be released.');
  },
  async companies(signal?: AbortSignal): Promise<ReleaseCompanyRecord[]> {
    const response = await apiClient.get<
      ApiResponse<
        Array<{ recId: number; dataArea: string; name: string; arabicName?: string | null }>
      >
    >('/v1/CompanyInfo', { signal });
    return requireData
      .array(response.data, 'Legal entities could not be loaded.', { status: 500 })
      .map((row) => ({
        id: String(row.recId),
        code: row.dataArea,
        name: row.name,
        nameAlias: row.arabicName ?? '',
      }));
  },

  async configure(
    id: string,
    input: ConfigureReleasedProductInput
  ): Promise<ReleasedProductRecord> {
    const response = await apiClient.put<ApiResponse<ReleasedProductRecord>>(
      `${endpoint}/${encodeURIComponent(id)}/configuration`,
      input
    );
    return requireData(response.data, 'The product could not be configured.');
  },

  async assignGroups(
    id: string,
    input: ReleasedProductGroupAssignment
  ): Promise<ReleasedProductRecord> {
    const response = await apiClient.put<ApiResponse<ReleasedProductRecord>>(
      `${endpoint}/${encodeURIComponent(id)}/groups`,
      input
    );
    return requireData(response.data, 'The product groups could not be assigned.');
  },

  async assignUnits(
    id: string,
    input: ReleasedProductUnitAssignment
  ): Promise<ReleasedProductRecord> {
    const response = await apiClient.put<ApiResponse<ReleasedProductRecord>>(
      `${endpoint}/${encodeURIComponent(id)}/units`,
      input
    );
    return requireData(response.data, 'The product units could not be assigned.');
  },

  async validate(id: string, signal?: AbortSignal): Promise<ReleasedProductValidation> {
    const response = await apiClient.get<ApiResponse<ReleasedProductValidation>>(
      `${endpoint}/${encodeURIComponent(id)}/validate`,
      { signal }
    );
    return requireData(response.data, 'The product could not be validated.');
  },
};
