# Released product lookup

D365-style **Item number** lookup for document lines: a server-paged grid of released products
(`InventTable`) with the columns **Item number, Search name, Product name, Item group, Item type**,
searched by item number or search name through `GET /api/v1/SalesTable/items`.

Used by sales order lines, inventory movement and counting journal lines, and transfer order lines,
so every page that picks an item shows the same lookup.

```tsx
<ReleasedProductLookupField
  value={row.itemId}
  disabled={disabled}
  onChange={(itemNumber, item) => onChange(itemNumber)}
/>
```

`onChange` also receives the lookup row, whose `unit` and `unitPrice` sales lines use as defaults.
Labels come from the `releasedProductLookup` translation keys.
