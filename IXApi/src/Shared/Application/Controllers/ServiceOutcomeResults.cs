using Microsoft.AspNetCore.Http;
using IAX.IXApi.Shared.Application.Contracts;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Api.Controllers
{
    /// <summary>
    /// One shape for a business refusal: an unsuccessful <see cref="APIResponse{T}"/> at 422,
    /// always carrying a sentence. Action endpoints used to answer with an anonymous
    /// <c>new { error }</c>, which left three different refusal shapes in the API for the same
    /// kind of outcome and, when the service returned no text, no message at all. A malformed
    /// request is a different case and stays with ValidationProblemDetails.
    /// </summary>
    public static class ServiceOutcomeResults
    {
        /// <summary>
        /// Used when a service reported no reason of its own. Services normally supply the
        /// sentence, so this only covers the case where one returns neither a result nor a text.
        /// </summary>
        public const string UnspecifiedRefusal = "The request could not be completed.";

        /// <summary>
        /// The sentence a 404 carries when the caller named no better one. Override it per
        /// endpoint, where the record's name is worth saying.
        /// </summary>
        public const string NothingFound = "The record was not found.";

        /// <summary>
        /// Refuses with 422 and a sentence, falling back to <paramref name="fallback"/> when the
        /// service reported no reason.
        /// </summary>
        public static ActionResult Refuse(
            this ControllerBase controller,
            string? error,
            string fallback = UnspecifiedRefusal)
        {
            var message = string.IsNullOrWhiteSpace(error) ? fallback : error;
            return controller.UnprocessableEntity(APIResponse<object>.Fail(message));
        }

        /// <summary>
        /// Translates the <c>(result, error)</c> outcome these services return, leaving the success
        /// body bare. This is the shape those endpoints already answered with, so adopting it
        /// changed nothing a caller reads on the happy path.
        ///
        /// Prefer <see cref="EnvelopeOrRefuse{T}"/> for a new endpoint. This overload exists
        /// because a bare success body is what the remaining un-enveloped endpoints send today,
        /// and each one can only move to the envelope together with its callers. It goes away when
        /// the last of them has moved.
        /// </summary>
        public static ActionResult OkOrRefuse<T>(
            this ControllerBase controller,
            T? result,
            string? error,
            string fallback = UnspecifiedRefusal)
        {
            return result is null
                ? controller.Refuse(error, fallback)
                : controller.Ok(result);
        }

        /// <summary>
        /// The same translation, with the payload inside <see cref="APIResponse{T}"/> — the shape
        /// the rest of the API answers with, and the one a client can unwrap in one place.
        /// </summary>
        public static ActionResult EnvelopeOrRefuse<T>(
            this ControllerBase controller,
            T? result,
            string? error,
            string fallback = UnspecifiedRefusal)
        {
            return result is null
                ? controller.Refuse(error, fallback)
                : controller.Ok(APIResponse<T>.Ok(result));
        }

        /// <summary>
        /// Presents an operation result that carries its own HTTP status, as the posting and
        /// journal services return: the payload enveloped on 200, otherwise the status with a
        /// sentence. Thirteen controllers had a private copy of this switch; nine of them agreed
        /// on exactly this mapping and differed only in <paramref name="fallback"/>.
        ///
        /// The arms return the typed results rather than <c>StatusCode(status, body)</c>, because
        /// a bare status produces a plain <c>ObjectResult</c> and the controller tests assert
        /// <c>NotFoundObjectResult</c>, <c>BadRequestObjectResult</c> and
        /// <c>UnprocessableEntityObjectResult</c> by type.
        /// </summary>
        public static ActionResult PresentOutcome(
            this ControllerBase controller,
            int statusCode,
            string? message,
            object? data,
            string fallback)
        {
            if (statusCode == StatusCodes.Status200OK)
                return controller.Ok(APIResponse<object>.Ok(data!, message ?? string.Empty));

            var body = APIResponse<object>.Fail(string.IsNullOrWhiteSpace(message) ? fallback : message!);
            return statusCode switch
            {
                StatusCodes.Status400BadRequest => controller.BadRequest(body),
                StatusCodes.Status404NotFound => controller.NotFound(body),
                StatusCodes.Status422UnprocessableEntity => controller.UnprocessableEntity(body),
                _ => controller.StatusCode(statusCode, body),
            };
        }

        /// <summary>
        /// For a lookup by key where the service distinguishes "no such record" (no result and no
        /// reason) from "refused" (a reason): 404 for the first, 422 for the second.
        ///
        /// The 404 carries the envelope too. It used to be a bodiless <c>NotFound()</c>, which
        /// left a client reading a third shape — nothing at all — for the one outcome it is most
        /// likely to want a sentence for.
        /// </summary>
        public static ActionResult NotFoundOrRefuse(
            this ControllerBase controller,
            string? error,
            string notFoundMessage = NothingFound)
        {
            return string.IsNullOrWhiteSpace(error)
                ? controller.NotFound(APIResponse<object>.Fail(notFoundMessage))
                : controller.Refuse(error);
        }

        /// <summary>
        /// <see cref="EnvelopeOrRefuse{T}"/> for the services that also report absence: the
        /// payload enveloped when there is one, otherwise 404 with <paramref name="notFoundMessage"/>
        /// when the service gave no reason and 422 with its reason when it did.
        /// </summary>
        public static ActionResult EnvelopeOrNotFound<T>(
            this ControllerBase controller,
            T? result,
            string? error,
            string notFoundMessage = NothingFound)
        {
            return result is null
                ? controller.NotFoundOrRefuse(error, notFoundMessage)
                : controller.Ok(APIResponse<T>.Ok(result));
        }
    }
}
