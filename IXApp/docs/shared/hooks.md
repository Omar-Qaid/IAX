# Shared hooks

The current domain-neutral hooks are:

- `useAsyncAction`: runs an async command with pending state.
- `useBulkDelete`: the `onDelete` a list page hands to its CRUD configuration — delete the selected rows, refresh, and report the outcome once.
- `useDebounce`: delayed value updates, default 300 ms.
- `useDisclosure`: local open/close/toggle controls.
- `useEscapeCancel`: cancels an editing state on Escape.
- `useLocalStorage`: typed persisted state.
- `useLogicalDrawerAnchor`: the drawer side for the current direction.
- `useNotifications`: stable helpers for the global notification queue.
- `usePageBreadcrumb`: registers the page's breadcrumb.
- `useScopedRecordSelection`: selection kept per scope.
- `useUnsavedChanges`: browser `beforeunload` protection only.
- `useLookupGridField`/`useGridLookupData`: infinite lookup data through TanStack Query.
- `useLogisticsAddress` and its geography query hooks.

Hooks should remain route- and domain-agnostic. Keep callbacks stable where they are passed to query keys or deeply memoized controls, and do not hide feature-specific API URLs inside shared hooks.

## Removed

`useListPage`, `useDocumentPage` (both the `shared/hooks` original and the `patterns/document`
re-export of it), `usePageRefresh`, `usePageMode` and `usePrevious` were deleted: nothing imported
them. The first two were generic page controllers with hard-coded English messages that competed
with the page patterns in `src/patterns`, and `usePageRefresh` was reached only through
`useListPage` and asked with `window.confirm`. Use a page pattern and `useConfirmation` instead. The
`PageMode` type `usePageMode` exported now lives with its only consumer, in
`shared/components/action-pane/types.ts`.
