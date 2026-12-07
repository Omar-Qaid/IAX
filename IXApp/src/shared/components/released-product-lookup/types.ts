/** One row of the D365 released products lookup (item number grid lookup). */
export interface ReleasedProductLookupRow {
  itemNumber: string;
  /** Search name (InventTable.NameAlias); kept as `name` for older callers too. */
  name: string;
  searchName?: string;
  productName?: string;
  itemGroup?: string;
  itemType?: string;
  /** Sales unit and unit price, used by sales lines as defaults. */
  unit?: string;
  unitPrice?: number;
}
