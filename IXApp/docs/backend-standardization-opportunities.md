# Backend standardization

These came up during the frontend refactoring, were written up as a handoff, and the first backend
stage has now acted on them. Counts were taken from `IXApi/src` on 2026-12-10 and rechecked on
2026-12-11.

## Done in the first backend stage

All of these are wire-compatible: the frontend needed no change, and the success body of every
endpoint is byte-identical to before.

1. **One refusal shape for action endpoints.** 49 sites in 19 Finance controllers answered a
   business refusal with an anonymous `new { error = ... }` at 422, two of them duplicating the
   text as `message` and several leaving it empty. They now go through the `ControllerBase`
   extensions in `src/Shared/Application/Controllers/ServiceOutcomeResults.cs` — `Refuse`,
   `OkOrRefuse`, `NotFoundOrRefuse` — which answer with `APIResponse<T>.Fail(message)`, keep the
   422, and always carry a sentence. No `UnprocessableEntity(new {` remains in `src`. The
   frontend interceptor already preferred `.message` over `.error`, so nothing moved on the
   client. (Was items 2 and 8.)

   The earlier recommendation here was to standardize on ProblemDetails. That was wrong: it would
   have set up a second standard competing with the `APIResponse<T>` envelope that 124 controllers
   and the model-state factory already use. The split the code actually justifies is by kind, and
   is now written down in `IXApi/docs/API_DESIGN.md`: a malformed request answers with
   field-keyed `ValidationProblemDetails`, a business refusal with one sentence, an unhandled
   exception with ProblemDetails.

2. **Validation failures carried neither their message nor their field names.**
   `Api/Filters/ErrorResponse.cs` flattened ModelState into a positional `List<string>` inside the
   envelope. Because the frontend interceptor takes its ProblemDetails branch on any truthy
   `errors` and found no `title`, every validation failure in the application surfaced as the
   generic "Validation error occurred"; `errorMapper.ts` then indexed that array by key and
   rendered `0 - N`, the first character of the first message. It now returns field-keyed
   `ValidationProblemDetails` at the same 422 — which is what `docs/API_DESIGN.md` already
   specified, so the code was violating its own documented contract.

3. **Default includes on every read.** `BaseController.GetById` passed `include: null!` and
   ignored `GetDefaultIncludes()`, though its own doc comment claimed otherwise, so a single
   record could come back without the related data its row in the list carries — which is why the
   vendor read needed a bespoke override to return the party name. All three reads now apply the
   list. The include overload is used only when defaults are declared, because the lambda
   overload is the signature a service override hooks (`WfProcessService`) and the include
   overload would bypass it. (Was item 3.)

Two further consolidations came out of inspecting the backend rather than the frontend:

4. **A read-only resource now says so in its base class.** 15 controllers hid every write and kept
   every read, spending 63 `[NonAction]` pass-through overrides to do it. `BaseController` was
   split into `ReadOnlyBaseController` (the reads) and `BaseController : ReadOnlyBaseController`
   (the writes); the 15 inherit the narrower one and the overrides are gone. Removing the member
   is a stronger guarantee than `[NonAction]` on a member that exists, because an in-process
   caller cannot reach it either.

5. **32 `[NonAction]` overrides did nothing.** Across 11 controllers they re-suppressed
   `CreateRange`, `UpdateRange` and `DeleteRange`, which the base already marks `[NonAction]`, so
   MVC never routed them in the first place.

## Deferred: each needs a coordinated frontend change

Not slipped into a backend-only stage, because each one changes what a client reads.

6. **One response envelope.** Measured on 2026-12-12, after the earlier count here proved to be
   wrong. Of the 220 controller files: 89 declare no action of their own and inherit the base's
   enveloped CRUD, so they are already consistent; 110 use `APIResponse<T>` in the actions they
   declare; and **21 declare 87 actions that return the bare object**. Those 87 are the whole of
   the inconsistency, not the 96 controllers claimed before — that figure came from grepping for
   the string `APIResponse` per file, which counts a thin `BaseController<T, TDto>` subclass as
   "bare" even though every endpoint it exposes is enveloped by the base.

   The 21 are concentrated: `OrganizationStructureController` alone declares 27,
   `CreditLimitController` 9, `FinancialDimensionController` 8, `InventTransferOrderController` 7.
   Enveloping them means changing each matching frontend call site in the same commit; the
   per-module unwrapping is already gone on the client, so each site becomes a
   `requireApiData` call rather than bespoke handling.

   **Pilot done, the rest not started.** `FinancialDimensionController` (8 actions) and
   `FinancialDimensionSetController` (4) are migrated, together with the 12 call sites in
   `financialDimensionApi.ts`, which all live in that one file. That pair was picked because it
   makes the pattern complete end to end without leaving a partly-migrated wire: backend returns
   `APIResponse<T>.Ok(...)` — through `EnvelopeOrRefuse` where the action already refused —, the
   client types the response `ApiResponse<T>` and unwraps with a file-level
   `apiDataRequirer({ resourceName: 'financial dimension' })`. Deletes answer
   `APIResponse<bool>.Ok(true, "Deleted successfully")` rather than a bare `{ deleted }`.

   `LedgerJournalTableController` (7 actions) and `CreditLimitController` (9) followed, with their
   call sites in `ledgerJournalApi.ts`, `ledgerTransVoucherApi.ts`, `creditLimitApi.ts` and
   `creditCollectionsApi.ts`. Both were internally inconsistent before: the journal controller
   enveloped `by-type` and `offset-accounts` while simulate, post, reverse and the three checks did
   not, and the credit controller enveloped its three `(result, error)` actions while its six
   collection reads did not.

   That work turned up a third shape and closed it. `NotFoundOrRefuse` answered a bodiless
   `NotFound()`, so the one outcome a client most wants a sentence for carried nothing at all. It
   now sends `APIResponse<object>.Fail(...)`, with `NothingFound` as the default sentence, and
   `EnvelopeOrNotFound<T>` pairs an enveloped success with that 404 for the services that report
   absence as well as refusal.

   **38 bare returns remain, across 23 controllers**, none more than five in one file:
   `AccountStructureController` (5), `LedgerSetupController` (3), then `WfRequestController`,
   `TaxParametersController`, `InventTransPostingController`, `LedgerSettlementController`,
   `LedgerParametersController`, `MainAccountController`, `LedgerYearEndCloseController`,
   `FiscalCalendarYearController` and `SysBackgroundJobController` with two each, and twelve more
   with one. A handful are false positives where the envelope sits in a local variable, as in
   `ReadOnlyBaseController.GetPaged`.

   The work stays per-controller, because each controller is its own wire change: envelope its
   actions, retype its frontend call sites (`tsc` catches every one that is missed), then fix the
   test mocks and `IsType<OkObjectResult>` assertions that read the old shape. `OkOrRefuse` exists
   only for the endpoints that have not moved; it collapses into `EnvelopeOrRefuse` when the last
   one has.

7. **Company scoping in the request.** Some endpoints take the company as a parameter
   (`salesParametersApi.get(company)`) and others read it from the request context. Pick one, the
   header or the context, for every company-scoped endpoint. (Was item 5.)

## Noted, not acted on

8. **`IBaseService` is declared in Shared but namespaced as Infrastructure.** The file is
    `src/Shared/Application/Services/IBaseService.cs`, yet its namespace is
    `IAX.IXApi.Infrastructure.Persistence.Services`. `ARCHITECTURE.md` rule 1 says Shared must
    stay independent of Infrastructure, and it does — there is no project reference, only a
    misleading name — but every controller in Shared appears to import Infrastructure, which
    makes the rule look broken when it is not. Correcting the namespace touches a large number of
    `using` lines and nothing else; it is a rename to schedule deliberately, not to fold into
    another change.

## Withdrawn

9. **One lookup contract, paged on the server.** The original entry claimed that
   `fetchUnitLookupPage` was the only lookup returning a real `LookupPage` and that the rest sent
   whole tables to the browser. Checked against the endpoints on 2026-12-12, that is not so. The
   lookup endpoints on `SalesTableController` — `units`, `items`, `ledger-dimensions`,
   `return-lots` — already take the same `search`, `pageNumber`, `pageSize` parameters and page in
   the database, and the matching frontend files already type their response as `LookupPage<T>`.
   `inventory-dimensions` and `tax-groups` return unpaged lists deliberately: they are small
   reference sets that every line grid shares and caches, and `warehouseInSite` validates against
   the whole set. A shared contract is effectively already in place.

   The ten remaining `lookupPageOf` call sites are not these endpoints. Four page over data that
   is already in memory and has no server side at all — process-builder nodes, report-designer
   fields, workflow control options. The other six page over small setup tables (workflow
   processes and categories, organization units) fetched with the generic list endpoint, where
   fetching once and searching locally answers every keystroke without a round-trip. Moving those
   to server paging would add a request per keystroke and remove instant search, for tables of
   this size. Worth revisiting only if one of those tables is observed to grow large.

10. **Date-only fields.** The original entry asked for `DateOnly` to serialize as `yyyy-MM-dd`.
   It already does: only 16 `DateOnly` properties exist in `src`, and System.Text.Json writes
   them that way without a converter. The actual cause of the `yyyy-MM-ddT00:00:00` values the
   frontend trims is date-only `DateTime` fields, and no global converter can tell those from a
   timestamp. It needs a per-field decision about which columns are dates, not a serialization
   standard. (Was item 6.)
