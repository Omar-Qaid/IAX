# Accounts receivable — settings gap implementation

Scope: basic D365 F&O parity for **AP, AR, General ledger and Inventory** only (see the
`implement-erp-settings` skill). A setting outside that scope stays **visible but read-only** on
its page, is **refused by the API**, and is listed here as out of scope — never hidden, never faked.

Status key: ✅ wired (an operation reads it) · ⚠️ partly wired · ❌ saved but no operation reads it ·
🔒 out of scope (read-only).

Review date: 2026-12-02.

## 1. Accounts receivable parameters (`CustParameters`)

| Field | Status | D365 behavior / gap | Priority |
|---|---|---|---|
| 14 fields read by AR operations | ✅ | — | — |
| `CreditLimitCheck` with customer `CreditMax` / `MandatoryCreditLimit` | ✅ | Credit limit checked at sales order confirmation (`SalesOrderConfirmationService`) — re-checked 2026-12-02 | — |
| `CreditLimit` (decimal) | 🔒 (2026-12-02) | Not a D365 CustParameters field; no operation reads it. Read-only; the API refuses a value other than 0. | — |
| `PriceDiscJournalNamePrice`, `…LineDisc`, `…MultilineDisc`, `…TotalDisc` | 🔒 (2026-12-02) | Not D365 CustParameters fields (D365 keeps trade agreement journal defaults elsewhere). Read-only; the API refuses a value. | — |
| `PriceDiscSearchMultilineDisc` | ✅ (2026-12-02) | Multiline discount implemented: lines whose items share a multiline discount group (new D365 field `InventTableModule.MultiLineDisc`, set on the released product) sum their quantity and take the `MultilineDiscSales` agreement; No switches the search off. | — |
| `PriceDiscMandatory` | 🔒 (2026-12-02) | Meaning not verified; read-only, the API refuses Yes. | — |
| `InvoiceJournalName`, `PackingSlipJournalName`, `CustNumSeqGroup`, `DlvReasonId` | 🔒 (2026-12-02) | Not D365 CustParameters fields; no operation reads them. Read-only; the API refuses a value. `SalesOrderType` is not exposed. | — |

## 2. Customer posting profiles (`CustLedger`, `CustLedgerAccounts`)

| Field | Status | Note |
|---|---|---|
| Summary account, prepayment, Table/Group/All resolution | ✅ | Invoice, payment, settlement |
| `Interest` | 🔒 | Interest notes — out of basic scope |

## 3. Methods of payment (`CustPaymModeTable`) — page: Accounts receivable › Setup › Methods of payment

| Field | Status | D365 behavior / gap | Priority |
|---|---|---|---|
| Code, name | ✅ | — | — |
| `AccountType`, `PaymentLedgerDimension` | ✅ (2026-12-02) | Ledger type defaults the journal offset. **Bank** type: `SubledgerPostingSupport.PaymModeBankAccountAsync` resolves the dynamic-account combination (no main account, display value = bank id) to the bank; customer and vendor payments use it when no bank is given, and an unknown method is refused. The customer methods page edits account type and payment account (filtered by type). | — |
| `PaymJournalNameId` | ✅ (2026-12-02) | Customer payment journal takes the method's journal name and its voucher series; a name that is not an active customer payment journal is refused naming the method. Without one the payment keeps the standard `CustPaym` journal. | — |
| `DiscGraceDays` | ✅ (2026-12-02) | Customer payment grants the cash discount up to the discount date plus the method's grace days (methods page: "Grace period"). | — |
| `PaymStatus`, `PaymSumBy`, `PaymGenerationLineLimit`, `PaymentType` | 🔒 | Payment proposal fields; not exposed on the page, stay at their defaults (no AR payment proposal). | — |
| `InterCompanyLedgerDimension` | 🔒 | Intercompany | — |
| ER / SEPA / class ids / `UseGer*` / `BankCustPaymIdTable` / `DirectDebit` / `PdcClearingPosting` / `ExportOnInvoice` / `PaymOnInvoice` / `FurtherPosting` / `BridgingAccountByBank` / `ExportRefund` / `*_W` / `Dim*` | 🔒 | Bank file export, direct debit, PDC, localisation | — |

## 4. Item model group policies used by AR (owned by Inventory)

| Setting | Status | Operation |
|---|---|---|
| Deduction requirements | ✅ (2026-12-02) | Yes: invoice limited to delivered qty. No: an explicit invoice line may include undelivered qty, delivered by the invoice itself. Gap: the invoice-all action still invoices delivered qty only. |
| Picking requirements | ✅ | Packing slip (and direct invoice delivery) only against picked quantity |
| Physical negative inventory | ✅ | Packing slip / direct delivery below on-hand at item cost price |
| Financial negative inventory | ✅ | No: sales invoice refused when site financial on-hand does not cover it |
| Post to deferred revenue on sales delivery (`PostPhysicalRevenue`) | ✅ | Packing slip physical posting, reversed at invoice |
| Post financial inventory | ✅ | No: invoice posts revenue only (no COGS / issue) |
| Item sales reservation | 🔒 | D365 `MCRReservation` is the Retail/call-center enum `MCRItemReservation` (SalesDefault 0, Automatic 1, Explosion 2, Manual 3). Now stored as that enum (2026-12-02); out of basic scope, so read-only and the API accepts SalesDefault only. |
| Same batch selection, consolidate requirement, FEFO / FIFO date-controlled | 🔒→❌ | Batch reservation order — not implemented; read-only |

## 5. Payment terms, cash discounts, charges (shared setup)

| Setting | Status | Note |
|---|---|---|
| Payment terms: due date fields, payment schedule | ✅ | — |
| Payment terms: `Cash`, `CashLedgerDimension`, `PostOffsettingAr` | 🔒 | Not exposed on the payment terms page; stay at No (cash terms are not implemented). |
| Cash discount codes | ✅ | Settlement reads them (`DiscPct` unused field is a duplicate of the percentage) |
| Charges debit/credit types and accounts | ✅ | Sales charges post by type |
| Delivery modes / terms: `McrExpedite`, `DomPriority`, ship-carrier, Intrastat fields | 🔒 | — |

## Implementation order

1. Methods of payment (shared design with AP): page fields, Bank-type resolution, server default + validation in customer payments.
3. ~~Item sales reservation~~ — Retail enum, out of basic scope (2026-12-02).
4. Trade agreement journal name defaults.
5. Invoice-all with Deduction requirements = No.
6. Read-only + API refusal for every 🔒 field.

## 6. D365 `CustParameters` schema review (`IXApi/src/infoTables.md`, 2026-12-02)

| D365 field | Status | Note |
|---|---|---|
| `POSTINGPROFILE` | ✅ | Our `CustPostingProfile` renamed to the D365 name `PostingProfile` (migration `ParametersPostingProfileD365Name`, a column rename — data kept). |
| `MANDATORYTAXGROUP` | ✅ (2026-12-02) | Added. Yes: a sales order or free text invoice line without a sales tax group is refused at posting (`SubledgerPostingSupport.RequireTaxGroupAsync`). Editable on the customer parameters page. |
| `AUTOSETTLE` | ✅ (2026-12-02) | Added as D365 `AutoSettle`. A customer payment that does not say whether to settle follows the parameter (Yes: settles open invoices; No: stays on account). The migration sets existing companies to **Yes**, which is how payments already behaved. Editable on the customer parameters page; the payment dialog takes it as its default. |
| `MAXMSTDIFF`, `MAXMSTOVERUNDER` | ❌ | Penny difference / over-under payment on settlement; needs the penny-difference system account. |
| `CREDITMAXCHECK` | ⚠️ | Ours is `CreditLimitCheck` (int). Needs the D365 enum name and values to align. |
| `RETURNORDERSREASONREQ` | ✅ (2026-12-03) | Yes: a return order without a return reason code is refused. Editable on the customer parameters page (Reasons). |
| `CANCELPAYMENTREASONREQ`, `TRANSREVERSALREASONREQ`, `CREDITNOTEREASONREQ` | ⚠️ (2026-12-03) | Fields added. D365 `ReasonTable` (financial reasons) now exists, with a page under General ledger setup. Storing the chosen reason needs D365 `ReasonTableRef` (schema pending), so these stay read-only and the API refuses Yes. |
| `POSTPACKINGSLIP` | ✅ (2026-12-06) | Added (migration `CustParametersPostPackingSlip`, existing companies set to **Yes**). No: a packing slip updates inventory physically but posts no physical revenue entries (`SubledgerPostingSupport.PostsPhysicalAsync`, revenue side), whatever the item model group says; the invoice then has nothing to reverse. Covered by `Packing_slip_posts_no_physical_ledger_entries_when_the_company_switch_is_off`. Editable on the parameters page (Updates tab). |
| `CASHDISC`, `CASHDISCFORPARTIALPAYM`, `CASHDISCFORCREDITNOTE` | ❌ | Cash discount administration options. |
| Collections, credit card, direct debit / SEPA, bills of exchange, interest, Tax Accounting Management (TAM), ER format mappings, project, retail (MCR), `*_W` / `*_RU` / other localization fields | 🔒 | Out of basic scope. |

Our fields that are **not** D365 `CustParameters` fields: `CreditLimit`, `PaymTermId`, `PaymMode`, `DlvMode`, `DlvReasonId`, `CurrencyCode`, `PriceDisc*`, `SalesOrderType`, `Reservation`, `TaxGroup`, `InvoiceJournalName`, `PackingSlipJournalName`, `CustNumSeqGroup`. In D365 these live in other tables (`SalesParameters.ORDERTYPE` / `RESERVATION`, `PriceParameters`, customer defaults). Moving them is a later alignment step.

## 7. Item discount groups (released product, sales) — 2026-12-02

| Field | Status | Note |
|---|---|---|
| `InventTableModule.LineDisc` | ✅ | Now editable on the released product (Sell: line discount group); line discount agreements by item group apply. |
| `InventTableModule.MultiLineDisc` | ✅ | Added (migration `InventTableModuleMultiLineDisc`); multiline discount agreements apply. |
| `InventTableModule.EndDisc` | ✅ | Now editable (total discount); the item counts toward the total discount. |

## 8. Reimbursement (Periodic tasks) — 2026-12-03

| Item | Status | Note |
|---|---|---|
| `CustParameters.MinRefund` | ✅ | Minimum reimbursement; customer parameters page. |
| `CustTable.VendAccount` | ✅ | Vendor account on the customer page (Payment defaults). |
| Reimbursement run | ✅ | `POST /api/v1/CustReimbursement`, page AR › Payments › Reimbursement. Customer credits move to the linked vendor (customer debit / vendor credit through a daily journal), the customer credits are settled, the vendor keeps an open payable to pay from AP. No bank movement. |
| Summarize customer | ✅ | One line per customer, otherwise one per credit transaction. |
| Include customers with outstanding debit transactions | ✅ | No: such customers are skipped. Yes: the full credits are reimbursed without netting debits (D365 behaviour). |
| One-time vendor creation | ❌ | A customer without a vendor account is skipped with the reason. |
| Credits in another currency, prepayments | ❌ | Left out. |
| Run in the background (batch) | 🔒 | Shown disabled; runs immediately. |

## 9. Accounts receivable parameters page layout — 2026-12-06

The page follows the D365 layout: 20 tabs, from General through Warehouse management, each holding its FastTabs (General: Customer, Sales default values, Sales setup, Sales quotations). Editable settings are the ones an operation reads: Minimum reimbursement, Mandatory tax group, Require reasons for return orders, Post packing slip in ledger, Posting profile, Sales tax on prepayment journal voucher, Posting profile with prepayment journal voucher, Automatic settlement, the four trade agreement search switches and **Prices > Date type** (`SalesParameters.PriceDateType`, read by sales price resolution; saving it creates the company's `SalesParameters` row when there is none). Other General-tab settings in the D365 form (invoice and tax exempt number requirements, one-time customer account, default transaction filter, payment schedule depreciation, employee responsible, registration number copy, order type, sales order pool, sales origin, period of validity, reservation, batch reservation, time zone preferences, direct delivery chains, mark order as voided, quantity prompt, On hold status, item list and customer information prompts, billing classifications, posting batch size, default note type, RMA validity, copying notes, quotation defaults) have no engine here and are shown read-only, never stored. Credit management points to the Credit limit management page. Tabs with no basic-scope settings show a not-available message. The non-D365 fields `PaymTermId`, `PaymMode`, `DlvMode`, `CurrencyCode`, `TaxGroup` (no reader) and the refused fields listed in section 1 are no longer on the page; their stored values are kept unchanged.
