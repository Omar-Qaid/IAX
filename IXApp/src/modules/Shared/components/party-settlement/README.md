# Party settlement

D365 settlement screens shared by customers (`CustSettlement`) and vendors (`VendSettlement`),
opened from the customer and vendor **Transactions** inquiries.

| Component / page | D365 form | What it does |
| --- | --- | --- |
| `ViewSettlementsDrawer` | View settlements | The selected transaction and every transaction it was settled against, with the amount each settlement moved. Read-only. **View history** opens Settlement history; **Settle transactions** opens the caller's settle form when it passes one. |
| `UndoSettlementDrawer` | Undo settlement | The account's settlements that can still be reversed, filtered by date of settlement (default: the last two months). Marking a row marks its whole settlement voucher. **Reverse** posts each marked voucher through the existing `customer-settlements/{voucher}/reverse` or `vendor-settlements/{voucher}/reverse` endpoint on the chosen reversal date (latest settlement date, today or a selected date, never before the settlement). |
| `SettlementHistoryPage` (`@modules/Shared/components/party-settlement`) | Customer / Vendor settlement | Settlement, Transactions and Cash discount tabs for one transaction or a whole account. |

Reads use `GET /api/v1/party-settlements/{customers|vendors}/{account}` (optional `transRecId`,
`fromDate`, `toDate`, `reversibleOnly`) and
`GET /api/v1/party-settlements/{customers|vendors}/{account}/transactions/{transRecId}`.
They run in the current company only, so a global-transactions row of another legal entity has no
settlement commands.

Not implemented: View related, View accounting and Export in View settlements stay visible and
disabled; the Financial dimensions, Payment and Collections tabs of Undo settlement are not shown
because the settlement rows carry no dimension, payment or collections data yet. The reversal services refuse a settlement that posted a cash discount, exchange
adjustment or penny difference; the drawer shows that message as returned.

```tsx
<UndoSettlementDrawer
  open={open}
  role="customer"
  accountNum={accountNum}
  canReverse={hasPermission(PERMISSIONS.CUSTOMER_PAYMENT_POST)}
  onClose={() => setOpen(false)}
  onReversed={refreshTransactions}
/>
```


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
`@modules/Shared/components/party-settlement`), permissions and navigation, and pass `onSettlementVoucher`
to open the voucher.

Reversals are their own rows with negated amounts, as D365 keeps them: nothing is hidden or netted
here. The companion drawers **View settlements** and **Undo settlement** live in
`@modules/Shared/components/party-settlement`.
