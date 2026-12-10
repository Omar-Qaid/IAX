/** A site or warehouse of the current company; warehouses carry their site. */
export interface SiteWarehouseOption {
  id: string;
  code: string;
  name: string;
  siteId?: string;
  [key: string]: unknown;
}

export interface SiteWarehouseOptions {
  sites: SiteWarehouseOption[];
  warehouses: SiteWarehouseOption[];
}
