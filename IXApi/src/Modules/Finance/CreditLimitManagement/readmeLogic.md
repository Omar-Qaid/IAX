# Credit limit management — logic

Basic D365 F&O **customer credit limit** only. Not included: D365 *Credit management*
(blocking rules, credit holds, credit groups, risk scores), Retail call-center credit review,
and anything warehouse (WMS) related.

## Settings

Stored in D365 `CustParameters` (one row per company), edited on the **Credit limit management**
page, API `GET/PUT /api/v1/CreditLimitManagement/parameters`.

| D365 field | Enum / type | Meaning |
|---|---|---|
| `CreditMaxCheck` | `TypeOfCreditmaxCheck`: None 0, Balance 1, BalanceDelivered 2, BalanceAll 3 | What the credit limit is compared with (see *Exposure*). |
| `CreditLimitCheckSales` | NoYes | Check when sales order documents post: confirmation, packing slip, invoice — and at order line entry. |
| `CreditLimitCheckFreeInvoice` | NoYes | Check when a free text invoice posts. |
| `CreditError` | NoYes | Posting over the limit: Yes = refused; No = warning only, posting continues. |
| `CreditLineError` | `CreditLineErrorType`: Error 0, Warning 1, MCRReview 2 | Order line over the limit: Error = line refused; Warning = line saved with a warning. MCRReview (Retail) is refused by the API. |

Per customer (`CustTable`): `CreditMax` (credit limit, accounting currency) and
`MandatoryCreditLimit`.

## Who is checked

- Both the order account and the invoice account of the document.
- `CreditMaxCheck = None`: only customers with `MandatoryCreditLimit = Yes`, against their balance.
- `CreditMax = 0`: **no limit**, unless `MandatoryCreditLimit = Yes` (then the limit is 0).

## Exposure (accounting currency)

| Check type | Exposure |
|---|---|
| Balance | Open customer balance (`CustTransOpen.AmountMst`) |
| BalanceDelivered | Balance + delivered (packing slip) but not yet invoiced sales order amounts |
| BalanceAll | Balance + every open sales order amount not yet invoiced |

Unbilled amounts include line discounts, multiline and total discounts, charges and sales tax,
converted to the accounting currency at the document date
(`AccountsReceivable/Confirm/Services/SalesOrderTotals.UnbilledExposureAsync`).

Exceeded when **exposure > credit limit**.

## Where it runs

All paths call `CreditLimitCheck.CheckAsync` — the only place the rule lives.

| Operation | Check point | Over the limit |
|---|---|---|
| Sales order confirmation | SalesPosting | `CreditError` |
| Packing slip posting | SalesPosting | `CreditError` |
| Sales invoice posting | SalesPosting | `CreditError` |
| Sales order line add / change | SalesLine | `CreditLineError` (refusal rolls the line back) |
| Free text invoice posting | FreeTextInvoice | `CreditError` |

A company with **no** `CustParameters` row keeps the previous behaviour: mandatory-limit customers are
checked at posting and refused.

## Migration of existing data

`CreditLimitManagementD365Fields`: the old `CreditLimitCheck` column is renamed to `CreditMaxCheck`
and its values 2 / 3 / 4 become the D365 values 1 / 2 / 3. Existing companies get
`CreditLimitCheckSales = Yes`, `CreditError = Yes` (as before: checked and refused at confirmation)
and `CreditLineError = Warning` (line entry was not checked before; now it only warns).

## Customer credit overview

`GET /api/v1/CreditLimitManagement/customers`: per customer — credit limit, mandatory flag, balance,
exposure for the company check type, and available credit (empty when the customer has no limit).
