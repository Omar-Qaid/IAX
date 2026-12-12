# Frontend conventions

Stack: React 19, MUI 9, TanStack Query 5, React Hook Form + zod, zustand, i18next, Vite 8.

Follow [architecture boundaries](./ARCHITECTURE-BOUNDARIES.md). Each concern has one home:

| Concern | Home | Example |
| --- | --- | --- |
| Business behavior, API adapters, request/response types | the owning feature in `src/modules/<area>/<feature>/` (`api`, `pages`, `components`, `details`, `lines`) | `finance/inventory/setup/api/inventParametersApi.ts` |
| Business components shared by several features | `src/modules/Shared/components/<name>/` with an `index.ts` | `site-warehouse-lookup`, `party-settlement`, `logistics` |
| Page compositions (layout, commands, persistence) | `src/patterns/<pattern>/` | `SetupPage`, `ListDetailsPage`, `SimpleListPage`, `master-detail` |
| Reusable UI without business rules | `src/shared/components/` | `DataGrid`, lookups, `feedback` |
| Infrastructure and pure helpers | `src/core/` | `apiClient`, `errors`, `utilities` |

Folders are kebab-case. Components and pages are PascalCase files (`InventParametersPage.tsx`), and hooks, APIs and helpers are camelCase (`useSiteWarehouseOptions.ts`, `inventParametersApi.ts`).

## Pages

Use an existing page pattern instead of composing layout and commands by hand. Use `SetupPage` for parameters, `ListDetailsPage` or `SimpleListPage` for master data, and `master-detail` for documents. Feature pages keep their own fields, columns, actions, permissions and API contracts.

## Server state and API access

- Use TanStack Query for server state, local React state for transient UI, and React Hook Form for form state. Don't copy query data into local state except as a form's initial values.
- Every request goes through `apiClient`, and every query passes its `signal` along. The interceptor turns every refusal shape (ProblemDetails, `{ message }`, `{ error }` with HTTP 422) into an `ApiError`. Feature APIs therefore unwrap `data` and nothing else:

  ```ts
  // finance/inventory/transfer-orders/api/inventTransferOrderApi.ts
  async function call<T>(request: () => Promise<{ data: T }>): Promise<T> {
    return (await request()).data;
  }
  ```

  The only `fetch` call is the external OpenStreetMap geocoder in workflow, which is not our API.
- Put the current company in the query key of company-scoped data: `['inventory', 'parameters', company]`.

### Unwrapping the `{ success, message, data }` envelope

Most endpoints answer with that envelope. Never write the check by hand: everything in
`@core/api/apiResponseData` throws the same `ApiError`, carrying the server's own `message` when it
sent one.

An API file that unwraps the same way in every method declares its wording and status once:

```ts
// finance/inventory/warehouses/api/inventSiteApi.ts
const requireData = apiDataRequirer({ resourceName: 'site' });
// -> 'The site response did not contain data.', status 500

// finance/inventory/item-groups/api/inventItemGroupApi.ts
const requireData = apiDataRequirer({ message: 'Item group request failed.', status: 400 });
```

Where each method reports its own refusal, declare only what they share and pass the sentence per
call. `requireData.array` additionally refuses a payload that is not an array, so a malformed list
cannot reach a grid as a non-iterable value:

```ts
// finance/product-information/products/api/releasedProductApi.ts
const requireData = apiDataRequirer({ status: 400 });
return requireData(response.data, 'Barcode could not be created.');
return requireData.array(response.data, 'Barcodes could not be loaded.');
```

For a single call in a file that needs nothing else, use `requireApiData(response, resourceName)` or
`requireApiArray(response, resourceName)` directly.

Pass `status: 400` for a refusal the user must fix, and leave the default 500 for a server fault:
query retry treats 4xx as final and 5xx as retryable (`core/api/queryClient.ts`). `createEntityApi`
already unwraps for the plain CRUD endpoints it covers.

## Loading, empty and error states

Use the shared feedback components for a page's or panel's whole state: `LoadingState`, `ErrorState`, `EmptyState`, `NoResultsState`, `AccessDeniedState`. A bare `CircularProgress` stands in for one of them only where the indicator sits inside a row of a lines editor, because `LoadingState` is page-scale (200 px minimum height); `PaymentDayLines`, `PaymentScheduleLines`, `CustomerPostingAccountsPanel` and `DocuView` do that deliberately.

A load error always offers a retry, and a failed request is never shown as an empty result:

```tsx
// finance/inventory/setup/pages/InventParametersPage.tsx
if (parameters.isLoading || lookups.isLoading) return <LoadingState />;
const error = parameters.error ?? lookups.error;
if (error || !parameters.data || !lookups.data)
  return (
    <ErrorState
      message={errorMessage(error, t('errors.generic', 'Unable to load inventory parameters.'))}
      onRetry={() => {
        void parameters.refetch();
        void lookups.refetch();
      }}
    />
  );
```

A state that means something in the business, such as customer parameters that are *not configured*, keeps its own message.

Quick-create drawers use `FastTabsDrawer` with `loadError` and `onLoadRetry` when their lookups can fail. Include every required lookup in the loading and error states, and retry only failed requests. For example, `InventJournalCreateDialog` combines journal-name and site/warehouse lookups, while the counting variant adds its worker lookup. Retrying does not discard the draft.

## Errors

To show a caught value, use `errorMessage(error, fallback)` from `@core/errors/errorMessage`. Don't write out `error instanceof Error ? error.message : …` yourself. Leave out the fallback to show the value as text. Use `mapErrorToMessage` when the first validation detail of an `ApiError` should be shown.

```ts
notifyError(errorMessage(error, t('errors.deleteFailed')));
setError(errorMessage(reason)); // falls back to String(reason)
```

For an `error` prop that has to tell "no error" apart from "an error", use `errorMessageOrNull`, not a hand-written conditional:

```tsx
// finance/inventory/inquiries/pages/InventOnHandPage.tsx
error={errorMessageOrNull(query.error)}
```

A list page's delete command is `useBulkDelete(api.remove, refresh)` from `@shared/hooks/useBulkDelete`, which deletes the selected rows, refreshes and reports the outcome once, so the page does not repeat the try/notify block.

## Dates

Default a date-only field or an `asOf` query to `todayIsoDate()` from `@core/utilities/dateUtils`. It returns the user's local calendar date. `new Date().toISOString().slice(0, 10)` returns the UTC date, which is a day off near midnight for users east or west of UTC.

```ts
const [asOf] = useState(todayIsoDate);
transDate: todayIsoDate(),
```

## Lookups, grids and dialogs

- Use `DataGrid` and the shared lookups. Master data that several features pick, such as sites and warehouses, units, released products and ledger accounts, comes from one shared source in `modules/Shared/components`. Example: `useSiteWarehouseOptions()` backs the sales order, inventory journals, transfer orders, inventory parameters and warehouse locations.
- A lookup whose records are already in memory builds its page with `lookupPageOf` and narrows it with `filterBySearchText`, both from `@shared/components/lookups/lookupPage`, instead of slicing and counting pages by hand. The caller says which text is searchable, because each lookup shows different columns:

  ```ts
  // workflow/lookups/processLookup.ts
  const filtered = filterBySearchText(processes, search, (p) => `${p.code ?? ''} ${p.name ?? ''}`);
  return lookupPageOf(filtered, pageNumber, pageSize);
  ```
- A grid column or header field that holds a master key gets a hover card (`preview: { entity }`) and, where a master form exists, a `masterRoute` link. Previews are registered per module in `previews/*RecordPreviews.ts`. See `docs/shared/record-preview.md`.

## Confirmations

Ask with `useConfirmation()` from `@shared/components/dialogs/useConfirmation`, never with `window.confirm`. It shows the themed, translated and RTL-aware `ConfirmationDialog`. Render `confirmationDialog` once in the component, then await `confirm`:

```tsx
// finance/product-information/products/components/ReleasedProductBarcodesDialog.tsx
const { confirm, confirmationDialog } = useConfirmation();
if (!(await confirm({ message: t('inventory.barcode.confirmDelete'), severity: 'error' }))) return;
```

A hook that owns commands returns the element for its page to render, as `useSalesOrderDocument` does. Re-check in-flight guards after the await, because the user may act while the dialog is open.

## Localization, RTL, permissions, company

- Write all text through a translation hook, and give a fallback for new keys. Don't assume a language or direction.
- Use `useAppTranslation` wherever the component needs the current language, `isRtl` or `changeLanguage` — that is, in pages and in any layout that mirrors. A component that needs nothing but `t` may call `useTranslation` directly, and the row-level parts of `DataGrid` deliberately do, because `useAppTranslation` resolves the language object on every render and a virtualized grid renders many rows.
- Use the existing permission checks and `useCompanyStore` instead of copies of them.
- A page whose permissions are the four CRUD entries of one prefix declares them with `crudPermissions` from `@core/permissions/crudPermissions`, which fails to typecheck on a prefix that lacks any of the four:

  ```ts
  // finance/inventory/item-groups/pages/InventItemGroupPage.tsx
  permissions: crudPermissions('INVENTORY_TRANSACTION'),
  ```

## Tests

- Render pages that need application providers with the shared renderer `@test/testUtils`. Each render gets its own `QueryClient`. A test that seeds a cache passes it in: `render(<Page />, { queryClient })`.
- Run vitest from PowerShell on Windows, because Git Bash fails at config load.
- Run the checks: `npm run typecheck` (`tsc -b`; plain `tsc -p .` checks nothing, because the root tsconfig only references the others), `npm run lint`, and `npx vitest run`.

See `docs/shared/README.md` for component guides and `docs/development.md` for the development workflow.
