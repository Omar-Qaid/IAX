# Inventory — settings gap implementation

Scope: basic D365 F&O parity for **AP, AR, General ledger and Inventory** only (see the
`implement-erp-settings` skill). A setting outside that scope stays **visible but read-only** on
its page, is **refused by the API**, and is listed here as out of scope — never hidden, never faked.

Status key: ✅ wired (an operation reads it) · ⚠️ partly wired · ❌ saved but no operation reads it ·
🔒 out of scope (read-only).

Review date: 2026-12-02.

## 1. Item model groups (`InventModelGroup`) — page: Inventory › Setup › Item model groups

| Setting | Status | Where it is read | Notes |
|---|---|---|---|
| Stocked product | ✅ | Purchase/sales demand, receipt, invoices | — |
| Inventory model | ✅ | Inventory close | FIFO, LIFO, Weighted average, **Weighted avg. date** (daily settlement, 2026-12-02). LIFO date, Standard cost, Moving average refused. |
| Include physical value | ✅ | Running average cost | Weighted average only |
| Include physical value in weighted average recalculation | 🔒→❌ | — | Refused on save |
| Fixed receipt price | 🔒 | — | Standard-cost style costing is outside basic scope; refused on save. |
| Post physical inventory | ✅ | Packing slip / product receipt physical posting | — |
| Post financial inventory | ✅ | Vendor/sales invoice, journals, close | No: inventory value not posted to ledger |
| Post to deferred revenue on sales delivery | ✅ | Packing slip | — |
| Accrue liability on product receipt | ✅ | Product receipt | — |
| Physical negative inventory | ✅ | Packing slip, direct sales invoice, inventory journals, transfer order shipment | Below on-hand at the item cost price; refused without one (2026-12-02) |
| Financial negative inventory | ✅ | Sales invoice | — |
| Quarantine management | 🔒 | — | WMS / quality |
| Registration / Receiving / Picking / Deduction requirements | ✅ | Receipt, vendor invoice, packing slip, sales invoice | All four, Yes and No |
| FIFO date-controlled, Backward from ship date, Same batch, Consolidate, FEFO, Pick criteria | 🔒 | — | Batch / date-controlled reservation is outside basic scope; read-only, refused on save. |
| Item sales reservation | 🔒 | — | D365 `MCRReservation` is the Retail/call-center enum `MCRItemReservation` (SalesDefault 0, Automatic 1, Explosion 2, Manual 3). Now stored as that enum (2026-12-02); out of basic scope, so read-only and the API accepts SalesDefault only. |
| Batch disposition code | 🔒 | — | Batch disposition master is outside basic scope. |
| Vendor batch purchase registration, Approved vendor check | 🔒 | — | D365 `PdsVendorCheckItem` (NoCheck 0, WarningOnly 1, NotAllowed 2) needs the approved vendor list (process industries). Now stored as that enum (2026-12-02); read-only, the API accepts NoCheck only. |
| Validate batch expiration, Override production reservation, Reservation | 🔒 | — | Production |

## 2. Item groups / inventory posting (`InventItemGroup`, `InventPosting`) — pages: Item groups, Posting

| Setting | Status | Notes |
|---|---|---|
| Posting rules (Table → Group → All, customer/vendor axis, tax group, category) | ✅ | `SubledgerPostingSupport.ResolveInventPostingAsync`; ambiguous equal rules refused (2026-12-02) |
| Sales: revenue, COGS/issue invoiced, delivered pair | ✅ | — |
| Purchase: receipt, expenditure for product/expense, accrual pair, prepayment | ✅ | — |
| Inventory: receipt, issue, profit, loss | ✅ | Journals and close |
| Discount (sales / purchase) | ❌ | Separate discount posting needs the AR/AP discount-posting parameter |
| Fixed receipt price profit/loss, purchase price variance | 🔒 | Depends on fixed receipt price (out of basic scope). |
| Fixed asset receipt, inter-unit, standard cost variance rows | 🔒 | Read-only on the page |
| Item group `TaxItemGroupIdSales`, `TaxItemGroupIdPurch` | ✅ (2026-12-02) | Default the released product's empty sales/purchase item sales tax group when the item group is set; a chosen value is never overwritten. | — |
| Item group `RevRecRevenueType` | 🔒 | Revenue recognition |

## 3. Inventory parameters (`InventParameters`)

| Field | Status | D365 behavior / gap | Priority |
|---|---|---|---|
| `DefaultUnitId` | ✅ | — | — |
| `MovementJournalNameId`, `LossProfitJournalNameId`, `TransferJournalNameId`, `CountJournalNameId` | ✅ (2026-12-02) | New journals default their name by type (API `JournalType`, lookups `DefaultJournalNames`, movement create dialog). Other journal pages still to use it. | — |
| `MultiSiteDefaultInventSiteId`, `MultiSiteDefaultInventLocationId` | 🔒 (2026-12-02) | In D365 these hold the values chosen at multisite activation; they are **not** document defaults (documents take site/warehouse from the item default order settings and the customer). Read-only on the page; the API refuses a change. | — |
| `MandatoryItemTaxGroup` | ✅ (2026-12-02) | Released product save refuses a missing sales/purchase item sales tax group when Yes. | — |
| `ReserveOnOrdered` | 🔒 | Reservation against ordered supply — refused | — |

## 4. Inventory journal names (`InventJournalName`)

| Field | Status | D365 behavior / gap | Priority |
|---|---|---|---|
| Journal type, voucher series, detail/summary, delete posted lines | ✅ | — | — |
| `LedgerDimension` (default ledger account) | ✅ | Movement lines without an offset take it (`InventJournalService` line validation; re-checked 2026-12-02) | — |
| `VoucherDraw`, `VoucherChange` | 🔒 | Not exposed by the API or any page; stay at their defaults. | — |
| `CountingStatusRegistrationPolicy` | 🔒 | Not exposed; stays at its default. | — |
| `ExcludeWarehouseInventoryUpdateLogs`, `RetailInventJournalPosAdjustmentType` | 🔒 | WMS / retail | — |

## Implementation order

2. Item group tax item groups → released product defaults; `MandatoryItemTaxGroup` validation.
3. Default site/warehouse from parameters.
4. ~~Item sales reservation as the D365 enum~~ — done 2026-12-02 (Retail, read-only).
6. Fixed receipt price (with its posting accounts) — only if confirmed in scope.
7. Reservation ordering (FIFO/FEFO date-controlled) — only if confirmed in scope (needs batch expiry data).

## Default order settings (`InventItemSalesSetup`, `InventItemPurchSetup`, `InventItemInventSetup`) — 2026-12-02

| Field | Status | Note |
|---|---|---|
| `Stopped` (default row) | ✅ | `ProductLifecyclePolicy.ValidateAsync` refuses a stopped item for that process (sales lines, packing slip, picking, inventory journals, transfer orders, purchase lines). A site-specific row does not stop the item. |
| `InventDimIdDefault` (sales default site / warehouse) | ✅ (2026-12-02) | Sales line site: the line, then the order header (D365 copies the header site to lines), then the item's sales default; the default warehouse applies when the site is the default one. Purchase / inventory defaults are not applied (AP deferred). |
| `LowestQty`, `HighestQty`, `MultipleQty` (sales) | ✅ (2026-12-02) | As D365 documents, a sales line quantity outside minimum / maximum / multiple **warns** (returned as the save message and shown on the sales lines grid); the line is still saved. `StandardQty` is the default quantity of a new sales line entered without one (2026-12-03). |
| `MandatoryInventSite`, `MandatoryInventLocation` (sales) | ✅ (2026-12-02) | A sales line on another site / warehouse is refused. Editable on the released product (sales defaults). Site-specific order settings rows and `Override` are not implemented. |
| `LeadTime`, `CalendarDays`, ATP fields | 🔒 | Delivery date control / ATP — out of basic scope. |

## Inventory parameters — counting lock (2026-12-03)

| Field | Status | Note |
|---|---|---|
| `InventParameters.LockCounting` | ✅ | Added (D365 field). Yes: an item on an unposted counting journal is refused by every other sales, purchase, inventory journal and transfer transaction (`ProductLifecyclePolicy`); the counting journal itself is excepted. Editable on the inventory parameters page. |
