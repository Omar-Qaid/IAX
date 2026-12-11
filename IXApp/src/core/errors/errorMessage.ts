/**
 * The message to show for a caught value: an Error's own message, otherwise `fallback`, otherwise
 * the value as text. Use `mapErrorToMessage` instead when an ApiError's validation details matter.
 */
export function errorMessage(error: unknown, fallback?: string): string {
  if (error instanceof Error) return error.message;
  return fallback ?? String(error);
}

/**
 * The message to show, or `null` when there is no error — for an `error` prop that has to tell
 * "no error" apart from "an error". Use `errorMessage` wherever a string is always wanted.
 */
export function errorMessageOrNull(error: unknown): string | null {
  return error instanceof Error ? error.message : null;
}
