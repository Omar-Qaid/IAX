# Party settlement

Shared read-only layout of D365 **Settlement history** (`CustSettlement` / `VendSettlement`),
used by the customer and vendor transaction inquiries. It shows the settlements of one
transaction (or of a whole account) on three tabs:

- **Settlement**: date of settlement, offset voucher and invoice, account, company, created by,
  offset currency and amount, amount settled, settled currency, discount used and exchange rate
  adjustment.
- **Transactions**: the settlement voucher with the row's own transaction (voucher, invoice,
  dates, settled amounts in transaction and accounting currency).
- **Cash discount**: the cash discount used by each settlement.

The page is built on `SimpleListPage`. Feature pages own the query (through
`@shared/components/party-settlement`), permissions and navigation, and pass `onSettlementVoucher`
to open the voucher.

Reversals are their own rows with negated amounts, as D365 keeps them: nothing is hidden or netted
here. The companion drawers **View settlements** and **Undo settlement** live in
`shared/components/party-settlement`.
