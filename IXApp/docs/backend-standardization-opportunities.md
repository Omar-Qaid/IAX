# Backend standardization opportunities (next phase)

These came up during the frontend refactoring. The frontend works with the current API as it is, so none of them blocks anything. The counts were taken on 2026-12-10 from `IXApi/src`, and rechecked on 2026-12-11.

1. **One response envelope.** 121 of 219 controllers return `APIResponse<T>`. The rest return the bare object, so the frontend still has to know which endpoint answers in which shape. The per-module unwrapping is now gone: every envelope goes through `@core/api/apiResponseData` (checked 2026-12-11, after the frontend refactoring consolidated 117 hand-written checks in 81 files onto it). Picking `APIResponse<T>` for every endpoint, and versioning the bare ones, would let the frontend unwrap in one place instead of each API file declaring its own subject and status.
   The wording and HTTP status of a refusal are still chosen per call site, because the server's `message` is often absent and the status decides whether TanStack Query retries. An envelope that always carried a message and a meaningful status would remove those choices from the frontend entirely.
2. **One refusal shape.** 19 files answer refusals with `new { error = ... }`. Others use `{ message }`, and one uses ProblemDetails. The frontend interceptor reads all three. Standardize on ProblemDetails (`title`, `detail`, `errors`), with business refusals as 422, and keep `{ error }` only until the frontend reads ProblemDetails alone.
3. **Default includes on every read.** `BaseController.GetDefaultIncludes()` was applied to the list but not to `GetById`, so the vendor read needed its own override to return the name. Make the base `GetById` load the default includes, so every entity read carries the same related data as the list.
4. **Lookup endpoints.** Sites/warehouses, units, released products and ledger accounts each have their own lookup endpoint, and their paging and search parameters differ. One lookup contract (`search`, `pageNumber`, `pageSize`, `sort`, plus the response with `code`, `name` and paging metadata) would let one frontend lookup adapter serve them all.
5. **Company scoping in the request.** Some endpoints take the company as a parameter (`salesParametersApi.get(company)`), and others read it from the request context. Pick one, the header or context, for every company-scoped endpoint.
6. **Date-only fields.** Date-only values sometimes come back as `yyyy-MM-ddT00:00:00`, and the frontend cuts them back with `.slice(0, 10)` or `formatDate`. Serialize `DateOnly` (or date-only `DateTime`) as `yyyy-MM-dd`.
7. **A lookup page that is already a page.** `fetchUnitLookupPage` is the only lookup whose endpoint
   returns a `LookupPage` the frontend can pass through; the rest return a bare list that the
   frontend pages in memory with `lookupPageOf`, which means the whole table travels to the browser.
   Serving the lookup contract of item 4 with real paging would let those lookups drop the in-memory
   step.
8. **Refusals that carry no message.** Several endpoints answer an unsuccessful envelope with an
   empty `message`, so each frontend call site has to supply the sentence the user reads (for
   example `'Barcode could not be deleted.'`). Filling `message` on the server would put the wording
   next to the rule that refused.
