# Party aging statistics

Shared read-only page for D365 `CustVendAgingStatistics`, used by customers and vendors.

- `PartyAgingStatisticsPage` renders the aging period grid (Period, Start date, End date, Open
  invoices, Open payments, Balance) with the Total row last, the Aging period definition and
  Criteria filters, and the Print / Transactions actions.
- Data comes from `@modules/Shared/components/party-aging` (`api/v1/party-aging/{customers|vendors}/{accountNum}`).
- Feature pages (`CustAgingStatistics`, `VendAgingStatistics`) own the query, the criteria state
  and the Transactions navigation.

Not included: aging period definition setup (the project has none, so only the standard
definition, Current plus 30-day periods back to 120+, is offered) and Print.
