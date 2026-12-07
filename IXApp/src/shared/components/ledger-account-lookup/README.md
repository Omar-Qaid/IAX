# Ledger account lookup

D365-style ledger account editor (main account with financial dimensions) for offset accounts,
charge accounts and line accounts: ledger dimensions searched and paged on the server
(`GET /api/v1/SalesTable/ledger-dimensions`). The value is the ledger dimension RecId.
`placement="cell"` (default) for line grids, `placement="form"` for forms and line details.
