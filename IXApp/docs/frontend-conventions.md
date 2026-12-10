# Frontend conventions

Follow [architecture boundaries](./ARCHITECTURE-BOUNDARIES.md): business behavior and API adapters belong to the owning module, page compositions to `patterns`, reusable UI to `shared`, and infrastructure to `core`.

- Keep routes and navigation in the app and feature route definitions. Use existing page patterns such as `SimpleListPage` and `ListDetailsPage` instead of duplicating their layout and commands.
- Keep request and response types with the feature API. Use the shared API client and propagate cancellation signals. Include the current company in query keys for company-scoped data; `CustomerGroupListPage` shows both company-scoped queries and invalidation.
- Use TanStack Query for server state, local React state for transient presentation, and the existing form components and React Hook Form where appropriate. Keep validation and domain rules in their feature.
- Use `DataGrid` and the existing lookup and dialog components. Feature pages retain their own columns, filters, actions, permissions and API contracts. See `docs/shared/data-grid.md` and `docs/shared/lookups.md`.
- Render loading, empty and error states through existing page patterns or shared feedback components. Preserve retry behavior and do not turn a failed request into a successful empty result.
- Use `useAppTranslation` and existing localization helpers for text and RTL; do not assume a fixed language or direction. Use existing permission checks and company context rather than duplicating them.
- In tests, use the shared renderer for pages needing application providers. Each render owns a separate query cache; production continues to use the application query client. Use a purpose-built wrapper when a test needs explicit control of its client.

See `docs/shared/README.md` for component-specific examples and `docs/development.md` for checks.
