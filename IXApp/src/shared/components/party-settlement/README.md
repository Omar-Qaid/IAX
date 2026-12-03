# Party settlement

D365 settlement screens shared by customers (`CustSettlement`) and vendors (`VendSettlement`),
opened from the customer and vendor **Transactions** inquiries.

| Component / page | D365 form | What it does |
| --- | --- | --- |
| `ViewSettlementsDrawer` | View settlements | The selected transaction and every transaction it was settled against, with the amount each settlement moved. Read-only. **View history** opens Settlement history; **Settle transactions** opens the caller's settle form when it passes one. |
| `UndoSettlementDrawer` | Undo settlement | The account's settlements that can still be reversed, filtered by date of settlement (default: the last two months). Marking a row marks its whole settlement voucher. **Reverse** posts each marked voucher through the existing `customer-settlements/{voucher}/reverse` or `vendor-settlements/{voucher}/reverse` endpoint on the chosen reversal date (latest settlement date, today or a selected date, never before the settlement). |
| `SettlementHistoryPage` (`@patterns/party-settlement`) | Customer / Vendor settlement | Settlement, Transactions and Cash discount tabs for one transaction or a whole account. |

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
