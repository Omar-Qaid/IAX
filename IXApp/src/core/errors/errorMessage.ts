/**
 * The message to show for a caught value: an Error's own message, otherwise `fallback`, otherwise
 * the value as text. Use `mapErrorToMessage` instead when an ApiError's validation details matter.
 */
export function errorMessage(error: unknown, fallback?: string): string {
  if (error instanceof Error) return error.message;
  return fallback ?? String(error);
}
