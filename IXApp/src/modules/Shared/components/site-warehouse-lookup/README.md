# Site and warehouse lookup

D365-style **Site** and **Warehouse** editors for document line grids, taken from the sales order
lines: searchable lists of the company's sites and warehouses (`GET /api/v1/SalesTable/inventory-dimensions`,
cached five minutes and shared by every grid).

- `WarehouseLookupField` offers only the warehouses of the line's `siteId` and reports the picked
  warehouse's site, so the caller can fill the line's site.
- After a site change, use `warehouseInSite(options, warehouse, site)` to clear a warehouse of
  another site.

Used by sales order lines and inventory movement and counting journal lines.
