# Accounts payable — settings gap implementation

Scope: basic D365 F&O parity for **AP, AR, General ledger and Inventory** only (see the
`implement-erp-settings` skill). A setting outside that scope stays **visible but read-only** on
its page, is **refused by the API**, and is listed here as out of scope — never hidden, never faked.

Status key: ✅ wired (an operation reads it) · ⚠️ partly wired · ❌ saved but no operation reads it ·
🔒 out of scope (read-only).

Review date: 2026-12-02.

## 1. Accounts payable parameters (`VendParameters`)

| Field | Status | Note |
|---|---|---|
| All 11 fields | ✅ | Every field is read by an AP operation. |

## 2. Vendor posting profiles (`VendLedger`, `VendLedgerAccounts`)

| Field | Status | D365 behavior / gap | Priority |
|---|---|---|---|
| Summary account, prepayment accounts, Table/Group/All resolution | ✅ | Vendor invoice, payment, prepayment | — |
| `PostingProfileClose` | ❌ | Settlement should post with the profile set for closing, not the transaction's profile | Low |

## 3. Methods of payment (`VendPaymModeTable`) — page: Accounts payable › Setup › Methods of payment

| Field | Status | D365 behavior / gap | Priority |
|---|---|---|---|
| Code, name | ✅ | — | — |
| `AccountType`, `PaymentLedgerDimension` | ✅ (2026-12-02) | Ledger type defaults the journal offset. **Bank** type: `SubledgerPostingSupport.PaymModeBankAccountAsync` resolves the dynamic-account combination (no main account, display value = bank id) to the bank; customer and vendor payments use it when no bank is given, and an unknown method is refused. The customer methods page edits account type and payment account (filtered by type). The vendor methods of payment page (General ledger setup › Vendor methods of payment) edits them. | — |
| `PaymJournalNameId` | ✅ (2026-12-02) | Vendor payment uses the method's journal name (and its voucher series) before the bank's vendor-payment journal name; a name that is not an active vendor disbursement journal is refused naming the method. | — |
| `PaymStatus`, `PaymSumBy`, `DiscGraceDays`, `PaymGenerationLineLimit`, `AllowPaymentCopies` | ❌ | Payment proposal behaviour (status required, summarise by, grace days for discount, line limit) | Low |
| `LastSequenceNumber*` | ❌ | Bank file sequence numbering | Low |
| `InterCompanyLedgerDimension` | 🔒 | Intercompany | — |
| `PdcClearingPosting`, `ExportOnInvoice`, `PaymOnInvoice`, `FurtherPosting`, `DirectDebit`, `BridgingAccountByBank`, `DimensionAttributeSet` | 🔒 | Post-dated cheques, bank file export, bridging, direct debit | — |

## 4. Item model group policies used by AP (owned by Inventory)

| Setting | Status | Operation |
|---|---|---|
| Receiving requirements | ✅ (2026-12-02) | Yes: vendor invoice limited to received qty. No: unreceived qty invoiced directly from ordered supply (also the pending invoice). |
| Registration requirements | ✅ | Product receipt only against registered quantity |
| Accrue liability on product receipt (`PostPhysicalPurchase`) | ✅ | Product receipt accrual; reversed by the invoice |
| Post financial inventory | ✅ | No: vendor invoice debits *Purchase expenditure for product* instead of inventory |
| Stocked product | ✅ | Non-stocked lines post to expense |
| Approved vendor check method | 🔒 | D365 `PdsVendorCheckItem` (NoCheck 0, WarningOnly 1, NotAllowed 2) needs the approved vendor list (process industries). Now stored as that enum (2026-12-02); read-only, the API accepts NoCheck only. |
| Vendor batch purchase registration | 🔒 | Batch registration on receipt |

## 5. Payment terms and charges (shared setup, used by AP)

| Setting | Status | D365 behavior / gap | Priority |
|---|---|---|---|
| Payment terms: method, days, months, cut-off day, payment schedule | ✅ | Due date calculation | — |
| Payment terms: `Cash`, `CashLedgerDimension` | ❌ | A cash term posts the payment together with the invoice | Low |
| Payment terms: credit card, CFM, ship carrier fields | 🔒 | — | — |
| Charges: debit/credit type and accounts (`CustType`/`VendType`, ledger dimensions) | ✅ | Purchase charges post by type | — |
| Charges: `CustPosting`/`VendPosting` | ❌ | Ledger posting-type label of the charge line | Low |
| Charges: `MaxAmount` | ❌ | Behavior not verified against D365 — do not implement until confirmed | — |
| Charges: Intrastat, retail, tax withholding fields | 🔒 | — | — |

## Implementation order

1. Methods of payment: page fields (account type, payment account with ledger/bank lookup), Bank-type resolution, server-side default + validation in vendor payments.
2. ~~`PaymJournalNameId` default for payment journals~~ — done 2026-12-02.
3. `PostingProfileClose` on settlement.
4. Read-only + API refusal for every 🔒 field on the methods page.

## 6. D365 `VendParameters` schema review (`IXApi/src/infoTables.md`, 2026-12-02)

| D365 field | Status | Note |
|---|---|---|
| `POSTINGPROFILE` | ✅ | Our `VendPostingProfile` renamed to `PostingProfile` (column rename — data kept). |
| `MANDATORYTAXGROUP` | ✅ (2026-12-02) | Added. Yes: a vendor invoice line without a sales tax group is refused at posting. API only (no AP parameters page yet — backend scope). |
| `AUTOSETTLE` | ❌ | Same as AR: payments settle unless on-account is requested. |
| `CHECKINVOICE` | ❌ | Duplicate vendor invoice number check; needs the D365 enum values. |
| `MAXMSTDIFF`, `MAXMSTOVERUNDER` | ❌ | Penny difference / over-under payment. |
| `PREPAYMENTPOSTINGPROFILE`, `TAXONPREPAYMENT` | ⚠️ | Ours: `AdvancePostingProfile`; tax on prepayment not stored for AP. |
| Invoice automation, workflow, broker / royalty (MCR), PSN (public sector), ER mappings, 1099 / W9, localization | 🔒 | Out of basic scope. |

## 7. Reopened 2026-12-03

| Field | Status | Note |
|---|---|---|
| `VendParameters.CheckInvoice` (`ReuseVoucher`: NoDuplicate 0 / NoDuplicateInYear 1 / AcceptDuplicate 2 / WarnDuplicate 3) | ✅ | Posted and pending vendor invoices: refuse a used number, refuse it within the same fiscal year (ledger fiscal calendar), or accept it (with a warning). Default NoDuplicate = previous behaviour. |
| Tax after cash discount (`TaxParameters.TaxLessCashDisc`) on vendor invoices | ✅ | Tax base reduced by the purchase order cash discount %. |
| Reverse tax on cash discount on vendor payments | ✅ | Tax share of the discount credited back to input tax and recorded as `TaxTrans`; company parameter or tax group flag. |
| AP parameters page | ❌ | Awaiting confirmation to build the AP front end. |
