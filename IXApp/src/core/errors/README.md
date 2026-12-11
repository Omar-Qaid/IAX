# Error infrastructure

Defines `AppError`, transport/domain error mapping, display messages, the root React `ErrorBoundary`, and the current reporter abstraction. API interceptors produce mapped errors; pages and shared feedback components decide how to render them.

To show a caught value, use `errorMessage(error, fallback)`: the Error's own message, otherwise the fallback (usually a `t(...)` text). Use `mapErrorToMessage` when an ApiError's first validation detail should be included.

[Core errors](../../../docs/core.md) · [Feedback UI](../../shared/components/feedback/README.md)
