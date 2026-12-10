# Party statistics pattern

`PartyStatisticsPage` is the shared read-only layout of D365 customer and vendor **Statistics**:
last invoice, last payment and general figures, then the Period statistics grid (current month,
last month, year to date, last year and total).

Feature pages (`CustStatistics`, `VendStatistics`) own the query, the permission check and the
route; the data comes from `partyStatisticsApi` in `@modules/Shared/components/party-statistics`
(`GET /api/v1/party-statistics/{customers|vendors}/{accountNum}`).

Collection letters, interest notes, canceled payments and used cash discount are not shown: the
backend does not record them, so they would always read zero.
