# Credit limit management — settings gap implementation

Scope: basic D365 customer credit limit (see `readmeLogic.md`). Added to scope by the user on
2026-12-03 as its own module.

Status key: ✅ wired · ⚠️ partly wired · ❌ not wired · 🔒 out of scope (read-only / refused).

| Field | Status | Note |
|---|---|---|
| `CustParameters.CreditMaxCheck` | ✅ | None / Balance / BalanceDelivered / BalanceAll (D365 values 0–3). |
| `CustParameters.CreditLimitCheckSales` | ✅ | Confirmation, packing slip, invoice, order line entry. |
| `CustParameters.CreditLimitCheckFreeInvoice` | ✅ | Free text invoice posting. |
| `CustParameters.CreditError` | ✅ | Refuse vs warn at posting. Posting warnings are not yet shown to the user (posting continues). |
| `CustParameters.CreditLineError` | ✅ / 🔒 | Error / Warning on order lines (warning shown on the sales lines grid). `MCRReview` is Retail: refused. |
| `CustTable.CreditMax`, `MandatoryCreditLimit` | ✅ | Edited on the customer. |
| `CustParameters.CreditLimit` (non-D365 field) | 🔒 | Read-only, refused (see AR gap file). |
| D365 Credit management (blocking rules, credit holds, credit groups, risk) | 🔒 | Not in basic scope. |
| `CustParameters.CredManGlobalParameter` | 🔒 | Enables D365 Credit management; not stored. |

## D365 Credit management tables (entities added 2026-12-03)

Added as backend entities with their D365 table and field names (from `infoTables.md`), with
`IEntityTypeConfiguration` each: `CredManParameters`, `CredManStatusCheckSetup`, `CredManGroup`,
`CredManReasonTable`, `CredManTable`, `CredManBlockReason`, `CredManCreditLimitAdjTable`,
`CredManCreditLimitAdjTrans`. Enum `CredManReason` uses the D365 values; other enum columns are
stored as their number until their AOT values are confirmed.

They are **stored only**: the basic credit limit check does not read them (credit holds, blocking
rules, groups and limit adjustments are D365 *Credit management*, the advanced feature). No API or
page yet. `CredManCreditLimitAdvanced` and `CredManCreditLimitCustGroup` were not in the schema file.
