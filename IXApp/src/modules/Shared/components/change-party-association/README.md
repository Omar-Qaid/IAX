# Change party association

D365-style **Change party association** drawer, shared by customers (`CustTable`) and vendors
(`VendTable`). It shows the account, its current global address book party (name and party
number) and a **New party record** lookup, and on **OK** re-points the account's `Party` to the
selected `DirPartyTable` record through `PUT /api/v1/party-association/{customers|vendors}/{account}`.

What changes and what does not:

- Only `CustTable.Party` / `VendTable.Party` changes. The account number, transactions, open
  balances, settlements, orders and posted invoices stay on the same account.
- The previous party is not renamed, merged or deleted; it may still be used by another role or
  company.
- Names and addresses shown afterwards come from the new party. Posted documents keep the values
  stored when they were created.

Validation happens on the server (the client mirrors it for immediate feedback): the account must
exist in the current company, the new party must exist, be active and differ from the current
one, it must not already hold the same role in the company, and the current party must still be
the one the drawer loaded (otherwise 409, refresh and retry).

```tsx
<ChangePartyAssociationDrawer
  open={open}
  role="customer"
  accountNum={record.accountNumber}
  canEdit={hasPermission(PERMISSIONS.CUSTOMER_UPDATE)}
  onClose={() => setOpen(false)}
/>
```

After a change the drawer invalidates `PARTY_ASSOCIATION_DEPENDENT_QUERY_KEYS` so list/details
pages and balances re-read the new party.
