# Shared payment setup

Foundation owns `PaymTerm`, `PaymDay`/`PaymDayLine`, `PaymSched`/`PaymSchedLine` and
`CashDisc`. Customers and vendors use the same records and page implementations.
The `/foundation/payment-*` and `/foundation/cash-discounts` routes expose this
shared setup; existing Accounts receivable URLs remain supported.

The common payment-method editor also lives here. It selects `CustPaymMode` or
`VendPaymMode` explicitly; their records and permissions remain separate.

Use the existing ListDetailsPage and TabularDetailPanel edit sessions, permissions,
company keys and API adapters. Preserve fields returned by the server that the
basic editor does not expose. Do not add editable screenshot fields without an
implemented API contract. In particular, CashDisc currently exposes one discount
ledger dimension and does not support chained discount codes or separate AR/AP
discount accounts.
