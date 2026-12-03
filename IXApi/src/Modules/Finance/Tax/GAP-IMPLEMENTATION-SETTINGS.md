# Tax — settings gap implementation

Scope: basic D365 sales tax. Status key: ✅ wired · ⚠️ partly wired · ❌ not wired · 🔒 out of scope (read-only / refused).

## Sales tax parameters (`TaxParameters`) — added 2026-12-03

Page: Tax › Setup › Sales tax parameters. API `GET/PUT /api/v1/TaxParameters`. One row per company (Key 0).
Enum values from the D365 AOT.

| Field | Status | Note |
|---|---|---|
| `CheckIntersection` | ✅ | Yes: a sales order line whose sales tax group and item sales tax group share no tax code gets a warning (line still saved), as in D365. |
| `JournalInclTax` | ✅ | Default for "Amounts include sales tax" on a new journal name (journal names page). Journal sales tax itself is still refused at posting. |
| `TaxCalculationDateType` (InvoiceDate 0 / DeliveryDate 1 / DocumentDate 2) | ✅ / 🔒 | Invoice date and Document date: the rate date comes from `TaxParametersService.RateDateAsync` (free text invoices use their document date; other invoices have no separate document date, so it equals the invoice date). Delivery date needs packing slip dates per invoice line: refused. |
| `CalculatePrinciple` (`TaxCalcPrin`: Total 0 / Line 1) | 🔒 | Engine calculates per line; Total refused. Stored default Line. |
| `TaxCurConvPath` (AccountingCurrency 0 / ReportingCurrency 1) | 🔒 | Accounting currency only. |
| `TaxObligationCompany` (Destination 0 / Source 1) | 🔒 | Intercompany; Destination only. The old non-D365 enum (None/Company/Vendor) on `TaxTrans` was replaced by the D365 one (stored values were all 0). |
| `ReverseOnCashDisc` | ✅ (AR) | Customer payment taking a cash discount splits it: the tax share (invoice sales tax × discount / invoice amount, per tax code) debits the sales tax payable account and is recorded as a `TaxTrans` on the payment voucher; only the net goes to the cash discount account. Vendor payments with a discount are refused while it is Yes (AP deferred). |
| `ConditionalTax`, `TaxLessCashDisc`, `CashDiscOnInvoice`, `DelayTaxCalculation`, `TaxOnOverpayment`, `MandatoryTaxDirection` | 🔒 | Not calculated; read-only, Yes refused. |
| `TaxGroup`, `TaxItemGroup`, `AllowDuplicates`, `ValidateTaxCode`, `TaxSpecifyLine`, `ReportAdjustment`, `PurchTaxOnOperations`, `TaxBranchEnabled`, exchange rate types | ❌ | Not stored yet; D365 meaning to confirm before adding. |
| Localization (`_CZ`, `_IN`, `_RU`, `_MY`, `_JP`, `_W`, …) and ER format mappings | 🔒 | Not stored. |

## Sales tax codes and groups

See the General ledger gap file (tax code rounding, group rounding, tax on tax, negative tax, reverse on cash discount).
