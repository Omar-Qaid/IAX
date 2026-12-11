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
        /// Translates the <c>(result, error)</c> outcome these services return: the payload as it
        /// is when there is one, otherwise a refusal. The success body is unchanged, so this does
        /// not alter what a caller reads on the happy path.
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
        /// For a lookup by key where the service distinguishes "no such record" (no result and no
        /// reason) from "refused" (a reason): 404 for the first, 422 for the second.
        /// </summary>
        public static ActionResult NotFoundOrRefuse(
            this ControllerBase controller,
            string? error)
        {
            return string.IsNullOrWhiteSpace(error)
                ? controller.NotFound()
                : controller.Refuse(error);
        }
    }
}
