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

6. **One response envelope.** 96 of 220 controllers return the bare object instead of
   `APIResponse<T>`, so the frontend still has to know which endpoint answers in which shape.
   Enveloping them means changing every matching frontend call site in the same commit. The
   per-module unwrapping is already gone on the client — every envelope goes through
   `@core/api/apiResponseData` — so the frontend side of this is a single adapter rather than 81
   files. (Was item 1.)

7. **One lookup contract, paged on the server.** Sites/warehouses, units, released products and
   ledger accounts each have their own lookup endpoint with different paging and search
   parameters, and `fetchUnitLookupPage` is the only one that returns a real `LookupPage`. The
   rest return a bare list that the browser pages in memory through `lookupPageOf`, so the whole
   table travels to the client. One contract — `search`, `pageNumber`, `pageSize`, `sort`, and a
   response carrying `code`, `name` and paging metadata — would let one frontend adapter serve
   them all and drop the in-memory step. (Was items 4 and 7.)

8. **Company scoping in the request.** Some endpoints take the company as a parameter
   (`salesParametersApi.get(company)`) and others read it from the request context. Pick one, the
   header or the context, for every company-scoped endpoint. (Was item 5.)

## Noted, not acted on

10. **`IBaseService` is declared in Shared but namespaced as Infrastructure.** The file is
    `src/Shared/Application/Services/IBaseService.cs`, yet its namespace is
    `IAX.IXApi.Infrastructure.Persistence.Services`. `ARCHITECTURE.md` rule 1 says Shared must
    stay independent of Infrastructure, and it does — there is no project reference, only a
    misleading name — but every controller in Shared appears to import Infrastructure, which
    makes the rule look broken when it is not. Correcting the namespace touches a large number of
    `using` lines and nothing else; it is a rename to schedule deliberately, not to fold into
    another change.

## Withdrawn

9. **Date-only fields.** The original entry asked for `DateOnly` to serialize as `yyyy-MM-dd`.
   It already does: only 16 `DateOnly` properties exist in `src`, and System.Text.Json writes
   them that way without a converter. The actual cause of the `yyyy-MM-ddT00:00:00` values the
   frontend trims is date-only `DateTime` fields, and no global converter can tell those from a
   timestamp. It needs a per-field decision about which columns are dates, not a serialization
   standard. (Was item 6.)
