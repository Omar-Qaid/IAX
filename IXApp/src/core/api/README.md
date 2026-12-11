# API infrastructure

`apiClient.ts` creates the Axios client from `apiConfig.ts`; `interceptors.ts` attaches session credentials and maps response failures. `apiError.ts` and `apiResponse.ts` define transport contracts, and `apiResponseData.ts` unwraps the `{ success, message, data }` envelope for every feature API — `requireApiData`, `requireApiArray` and `requireApiSuccess` for one-off calls, `apiDataRequirer` for a file that unwraps the same way throughout. `createEntityApi.ts` builds the transport for a plain CRUD endpoint. `queryClient.ts` configures shared TanStack Query defaults.

Feature endpoints belong in their module API folder. Pages should consume module hooks/services instead of calling this client directly.

[API and state](../../../docs/api-and-state.md) · [Error infrastructure](../errors/README.md)
