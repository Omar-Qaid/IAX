import { ApiError } from './apiError';
import type { ApiResponse } from './apiResponse';

/** How an API file describes an envelope that carried no data. */
export interface EnvelopeFailure {
  /**
   * Subject of the default wording `The <resourceName> response did not contain
   * data.`. Ignored when `message` is given.
   */
  resourceName?: string;
  /** Complete sentence to use instead of the default wording. */
  message?: string;
  /**
   * Status carried by the thrown `ApiError`. Defaults to 500. Query retry
   * treats 4xx as final and 5xx as retryable, so a refusal that must not be
   * retried passes 400.
   */
  status?: number;
}

/**
 * Unwraps the `{ success, message, data }` envelope the API returns, or throws
 * an `ApiError` carrying the server's message.
 *
 * Use this for a one-off call. An API file that unwraps the same way in every
 * method declares one `apiDataRequirer` instead of repeating the subject.
 */
export function requireApiData<T>(
  response: ApiResponse<T>,
  subject: string | EnvelopeFailure,
  options: Omit<EnvelopeFailure, 'resourceName'> = {}
): T {
  return unwrap(response, failureOf(subject, options));
}

/** A resource name, or the whole failure for a call that words its own refusal. */
function failureOf(
  subject: string | EnvelopeFailure,
  options: Omit<EnvelopeFailure, 'resourceName'>
): EnvelopeFailure {
  return typeof subject === 'string'
    ? { resourceName: subject, ...options }
    : { ...subject, ...options };
}

/**
 * Like `requireApiData`, but also refuses an envelope whose payload is not an
 * array, so a malformed list cannot reach the grid as a non-iterable value.
 */
export function requireApiArray<T>(
  response: ApiResponse<T[]>,
  subject: string | EnvelopeFailure,
  options: Omit<EnvelopeFailure, 'resourceName'> = {}
): T[] {
  return requireApiArrayWith(response, failureOf(subject, options));
}

function requireApiArrayWith<T>(response: ApiResponse<T[]>, failure: EnvelopeFailure): T[] {
  if (!response.success || !Array.isArray(response.data)) throw envelopeError(response, failure);
  return response.data;
}

/**
 * Refuses an unsuccessful envelope without requiring a payload, for a command
 * whose answer carries nothing to read.
 */
export function requireApiSuccess(
  response: ApiResponse<unknown>,
  message: string,
  status?: number
): void {
  if (!response.success) throw envelopeError(response, { message, status });
}

/**
 * Builds the per-file `requireData` helper, so an API file states its subject,
 * wording and status once instead of reimplementing the envelope check. The
 * helper takes an optional per-call message for files whose methods each report
 * their own refusal.
 *
 * ```ts
 * const requireData = apiDataRequirer({ resourceName: 'site' });
 * const requireData = apiDataRequirer({ message: 'Item group request failed.', status: 400 });
 * const requireData = apiDataRequirer({ status: 400 });
 * requireData(response.data, 'The products response did not contain data.');
 * ```
 */
export function apiDataRequirer(failure: EnvelopeFailure = {}) {
  const requirer = <T>(response: ApiResponse<T>, message?: string, options?: Overrides): T =>
    unwrap(response, override(failure, message, options));
  /** Same check, but the payload must also be an array. */
  requirer.array = <T>(response: ApiResponse<T[]>, message?: string, options?: Overrides): T[] =>
    requireApiArrayWith(response, override(failure, message, options));
  return requirer;
}

type Overrides = Omit<EnvelopeFailure, 'message'>;

function override(
  failure: EnvelopeFailure,
  message?: string,
  options?: Overrides
): EnvelopeFailure {
  if (message === undefined && options === undefined) return failure;
  return { ...failure, ...options, ...(message === undefined ? {} : { message }) };
}

function unwrap<T>(response: ApiResponse<T>, failure: EnvelopeFailure): T {
  if (!response.success || response.data == null) throw envelopeError(response, failure);
  return response.data;
}

function envelopeError(response: ApiResponse<unknown>, failure: EnvelopeFailure): ApiError {
  const fallback =
    failure.message ?? `The ${failure.resourceName ?? 'server'} response did not contain data.`;
  return new ApiError(response.message || fallback, failure.status ?? 500);
}
