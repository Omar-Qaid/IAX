# Foundation reference review — 12 December 2026

This pass starts with shared Foundation setup. It follows the basic ERP scope in
`.agents/skills/d365-parity/SKILL.md`, the frontend architecture boundaries, and
the ListDetailsPage, TabularDetailPanel, LookupField and record-preview patterns.
It does not claim pixel-identical rendering or complete D365 feature parity.

## Image analysis before implementation

| Reference | Composition and behavior | Implementation decision |
| --- | --- | --- |
| `PaymTerm.png`, `CustPaymTerm.png` | Same terms-of-payment screen: narrow record list, two header fields, five Setup columns with compact fields and switches, then Other. Method determines due-date calculation; schedule/day are references. | One Foundation implementation and API for both customers and vendors. Keep legacy routes. Remove the incorrect method-of-payment master link; enable cutoff day only for Cutoff date. |
| `CustPaymDay.png` | Record list, payment-day/description header, Payment day lines FastTab with Add/Remove and Week/Month, weekday and month-day columns. | Retain shared page/grid edit sessions and persisted PaymDay/PaymDayLine API. Move ownership to Foundation. |
| `CustPaymSched.png` | Record list, two header fields, six General columns, Payment lines grid and collapsed Note. | Retain existing persisted basic schedule editor and line grid, shared through Foundation. No new retail installment behavior or unsupported Note field. |
| `CashDisc.png` | Record list, stacked overview fields, Discount principle and AR/AP posting groups. | Share the existing basic CashDisc page. The current DTO supports one ledger dimension; chained discount codes, separate customer/vendor accounts and the full pictured layout remain gaps. |
| `FiscalCalendars.png` | Calendar selector and year list; year dates above an ordered opening/operating/closing-period grid. | Reuse existing FiscalCalendarsPage and shared fiscal-calendar data. Budget cycles are excluded. |
| `LedgerCalendars.png` | Calendar/year selectors and period list; calendar/year/period summary above legal-entity status and module-access columns. | Reuse existing company-scoped LedgerCalendarsPage; period status and access remain API controlled. |
| `Ledger.png` | Single-record ledger header, account structures grid, Currency FastTab and gain/loss accounts. | Retain existing LedgerPage. Revaluation execution and balancing dimensions remain outside basic scope. |

The references use compact underlined fields, approximately 184px standard field
widths, 41px group gaps and shared command/selection treatment. Existing project
theme tokens and responsive patterns remain authoritative. Cash discounts is an
explicit visual/contract gap, not a finished pixel match.

No dedicated currency/exchange-rate setup image was found in ImageUiRefernece.
The existing exchange-rate page composition was retained rather than inventing a
reference. Its hard-coded pairs/rates were replaced with the existing
ExchangeRateCurrencyPair and ExchangeRate APIs. Type and pair selections scope
data; date filters include overlapping validity ranges. Rates validate positive
amounts and date order, preserve concurrency fields, and save through the shared
grid edit session. Open-ended dates use the API's existing default-date contract.
The exchange-rate-types command now opens the actual rate editor.

## Shared ownership and scope

`foundation/payment-setup` owns payment terms, days, schedules and discounts,
including their adapters and line editors. The common payment-method editor also
lives there, with distinct customer/vendor endpoints and permissions. Existing
Accounts receivable URLs still load these same components. Foundation routes and
General ledger setup navigation expose the shared records to other workflows.

No posting engine, tax calculation, table, migration, revaluation, consolidation,
budgeting or year-end-close behavior was added. Concurrent General ledger edits
by another workspace process are outside this change.

## Functional sources

- [Payment terms and payment days](https://learn.microsoft.com/en-us/dynamics365/finance/general-ledger/tasks/establish-customer-payment-terms): shared AR/AP setup and due-date calculation.
- [Cash discounts](https://learn.microsoft.com/en-us/dynamics365/finance/cash-bank-management/cash-discounts): shared discount setup and supported D365 posting options.
- [Configure ledgers](https://learn.microsoft.com/en-us/dynamics365/finance/general-ledger/configure-ledger): ledger currencies, exchange-rate types, fiscal calendar and ledger calendar.
- [Fiscal calendars, years and periods](https://learn.microsoft.com/en-us/dynamics365/finance/budgeting/fiscal-calendars-fiscal-years-periods): shared calendars and company-specific period controls.

## Verification scope

Browser tests use isolated API fixtures and verify requests/reload behavior; they
do not prove live-database persistence. Foundation route screenshots are emitted
by `e2e/foundation-payment-setup.pw.ts`. Exchange-rate behavior is covered by
`e2e/foundation-exchange-rates.pw.ts` and `ExchangeRateApi.test.ts`. Existing payment
setup and reference setup tests remain regression coverage. Final executed
results are reported with the delivery.
