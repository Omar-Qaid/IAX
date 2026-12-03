# General ledger — settings gap implementation

Scope: basic D365 F&O parity for **AP, AR, General ledger and Inventory** only (see the
`implement-erp-settings` skill). A setting outside that scope stays **visible but read-only** on
its page, is **refused by the API**, and is listed here as out of scope — never hidden, never faked.

Status key: ✅ wired (an operation reads it) · ⚠️ partly wired · ❌ saved but no operation reads it ·
🔒 out of scope (read-only).

Review date: 2026-12-02. Method: every field of each settings table was checked for a reader
outside its own CRUD service, DTOs, seeders and validators; key findings were confirmed by hand.

## 1. Journal names (`LedgerJournalName`) — page: General ledger › Journal setup › Journal names

| Field | Status | D365 behavior / gap | Priority |
|---|---|---|---|
| Journal type, voucher series, new voucher, number allocation at posting, fixed offset account, offset account type, currency, fixed rate, detail level, amounts include sales tax | ✅ | Read by journal entry and posting | — |
| `OffsetLedgerDimension` (offset account), `DefaultDimension` | ✅ | New lines default the offset account and dimensions (re-checked 2026-12-02: the first scan matched the commented-out navigation properties) | — |
| `ApproveActive`, `ApproveGroupId` | 🔒 (2026-12-02) | Approval groups need D365 user groups (System administration), which do not exist. Fields are read-only on the journal names page; posting and the setup check **refuse** a journal whose name has Approval active. Workflow approval status is now also enforced at posting. | — |
| `DelayTaxCalculation` | 🔒 | Not exposed by the API or any page; stays No (journal tax is refused anyway). | — |
| `TaxHideAmountFields` | ✅ n/a | Journal tax is refused, and the journal lines page shows no sales tax amount field, so there is nothing to hide. | — |
| `RemoveLineAfterPosting` | 🔒 | Not exposed; stays No (a journal posts all lines or none). | — |
| `EndBalanceControl` | 🔒 | Not exposed; posting already requires every voucher to balance. | — |
| `WorkflowApproval` | 🔒 | Workflow approval engine — out of basic scope | — |
| `IsAdvancedPayment`, `LedgerJournalFeePosting`, `TaxBookTypeJournal` | 🔒 | Advance payment / fee / tax book localisations | — |

## 2. Account type numbering (`LedgerJournalACType`)

| Item | Status | Note |
|---|---|---|
| Enum values | ✅ (2026-12-02) | D365 platform values (Bank = **6**, Fixed assets = 5, RU types 12–15), confirmed against the AOT; migration `LedgerJournalACTypeD365Values` applied. |

## 3. General ledger parameters (`LedgerParameters`)

| Field | Status | D365 behavior / gap | Priority |
|---|---|---|---|
| Posting/period/voucher fields read by journal posting (11 fields) | ✅ | — | — |
| `ReverseOppositeSignAmounts` | ⚠️ (2026-12-02) | Reversal posts the opposite side. Opposite-sign amounts on the same side need the posting engine to carry the side apart from the sign; until then a reversal is **refused by name** when Yes. | Low |
| `DimensionValuesUsedForSummaryAccount` | ❌ | Which dimensions are kept on subledger summary accounts | Low |
| `PeriodClosingPosting`, `DeleteOpening`, `OpeningVoucher`, `OpeningWithoutBudget` | 🔒 | Year-end close / opening balances | — |
| `AdvancedLedgerSettlement`, `EnableLedgerSettlement*` (5 fields) | 🔒 | Advanced ledger settlement | — |

## 4. Currencies (`Currency`) — shared setup

| Field | Status | D365 behavior / gap | Priority |
|---|---|---|---|
| Code, name, symbol, general rounding | ✅ | — | — |
| `RoundOffSales`, `RoundOffTypeSales` | ⚠️ (2026-12-02) | 0 or 0.01 with Ordinary (the D365 default, identical to the implemented 0.01 rounding) is accepted; any other rule or method (RoundOffType: Ordinary 0 / RoundDown 1 / RoundUp 2) is **refused by the currency API by name** — the round-off total and its round-off posting are not implemented. Method fields read-only. | Low |
| `RoundOffPurch`, `RoundOffTypePurch` | ⚠️ (2026-12-02) | 0 or 0.01 with Ordinary (the D365 default, identical to the implemented 0.01 rounding) is accepted; any other rule or method (RoundOffType: Ordinary 0 / RoundDown 1 / RoundUp 2) is **refused by the currency API by name** — the round-off total and its round-off posting are not implemented. Method fields read-only. | Low |
| `RoundOffPrice`, `RoundOffTypePrice` | ⚠️ (2026-12-02) | 0 or 0.01 with Ordinary (the D365 default, identical to the implemented 0.01 rounding) is accepted; any other rule or method (RoundOffType: Ordinary 0 / RoundDown 1 / RoundUp 2) is **refused by the currency API by name** — the round-off total and its round-off posting are not implemented. Method fields read-only. | Low |
| `CurrencyCodeIso` | 🔒 | Used by bank files / reporting only (out of basic scope); stored and required on the currency page. | — |
| `IsEuro`, `LtmRoundOff*` | 🔒 | EMU triangulation / localisation; `LtmRoundOff*` read-only and refused unless 0 / Ordinary | — |

## 5. Sales tax (`TaxTable`, `TaxGroupHeading`) — shared setup

| Field | Status | D365 behavior / gap | Priority |
|---|---|---|---|
| Tax code values, ledger posting group, tax groups / item tax groups | ✅ | Tax is resolved and posted | — |
| `TaxRoundOff`, `TaxRoundOffType` | ⚠️ (2026-12-02) | 0.01 normal rounding (the D365 default) is calculated; any other precision or type is **refused at posting by name** instead of posting a wrong amount. Per-code rounding is not calculated. | Low |
| `TaxGroupRounding` (group) | ⚠️ (2026-12-02) | Only None (per-line rounding) is calculated; any other value is **refused at posting by name**. | Low |
| `TaxReverseOnCashDisc` (group) | ✅ (2026-12-03) | A tax group with the flag reverses its tax on a cash discount taken by a customer or vendor payment (credit/debit back to the tax account, `TaxTrans` on the payment voucher), as `TaxParameters.ReverseOnCashDisc` does for every group. | — |
| `TaxIncludeInTax`, `NegativeTax` | ✅ / ⚠️ (2026-12-02) | `NegativeTax` enforced: a negative rate posts only on a code that allows it. `TaxIncludeInTax` = Yes is refused at posting by name. | — |
| `UnrealizedTax` | 🔒 | Conditional sales tax | — |
| `RepField*`, `*_W`, `TaxPackagingTax`, Intrastat, EU sales list | 🔒 | Tax reporting codes / localisation | — |

## Implementation order

1. Finish `LedgerJournalACType` (tests, apply migration).
3. Currency rounding (sales / purchase / price) and tax rounding (code + group).
4. (Journal approval: refused — needs user groups, out of scope.)
5. Make every ❌ field that will not be built read-only on its page and refused by the API; mark every 🔒 field read-only.

## D365 `LedgerParameters` schema review (`IXApi/src/infoTables.md`, 2026-12-02)

60 of the 117 fields exist under their D365 names. Missing fields that matter for basic GL:

| D365 field | Status | Note |
|---|---|---|
| `AllowMultipleTransactionsWithinOneVoucher` | ⚠️ | The field exists (the schema scan missed it). It is reported as not enforced by the journal setup diagnostic (`LedgerJournalParameterControls.Unenforced`); D365's "one transaction" rule must be confirmed before it is enforced. |
| Budget appropriation / encumbrance, revenue recognition (RevRec), public sector (PSN), ledger settlement, withholding tax, ER / e-ledger formats, localization | 🔒 | Out of basic scope. |

## General ledger parameters (`LedgerParameters`) — page and settings, 2026-12-03

Page: General ledger › Setup › General ledger parameters (`GET/PUT /api/v1/LedgerParameters`).

| Field | Status | Note |
|---|---|---|
| `CheckVoucher` | ✅ | "Check for voucher used": posting refuses a voucher number already on a posted entry (was refused as unapplied before). |
| `CheckContinuous` | ✅ | "Check for continuous numbers": posting refuses a journal whose voucher number sequence is not marked continuous. |
| `TransactionReversalCorrection` | ✅ | Reversal lines are marked as corrections. |
| `EnableLedgerSettlement` | ✅ | Ledger settlement allowed only when Yes. |
| `CheckJournalizing`, `ReverseOppositeSignAmounts`, `LimitedOpenFiscalPeriods`, `EnableLedgerSettlementPartialSettlement` | 🔒 | Not applied: read-only on the page; the API refuses Yes. |
| `AllowMultipleTransactionsWithinOneVoucher` | ⚠️ | Read-only; reported as not enforced by the journal setup check (D365 rule to confirm). |
| `MaxRoundingDifferenceMst` | ⚠️ | Stored; read-only on the page. Posting still requires exact balance (stricter). |
| `PeriodClosingPosting`, `DeleteOpening`, `OpeningVoucher`, `YearClosed` | 🔒 | Year-end close fields: read-only on the page. |
| `AbortErrorAccount` | 🔒 | Not shown; kept as stored. |
