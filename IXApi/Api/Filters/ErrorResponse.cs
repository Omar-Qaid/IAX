using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Api.Filters
{
    public class ErrorResponse
    {
        /// <summary>
        /// Answers a model-state failure with field-keyed <see cref="ValidationProblemDetails"/>.
        /// A malformed request needs to say which field is wrong, which is what ProblemDetails
        /// specifies and what a form needs to highlight the offending input; a business refusal
        /// needs one sentence instead, and keeps using APIResponse.Fail. The previous shape
        /// flattened ModelState into a positional list inside the envelope, so a client reading
        /// `errors` as a field-to-messages map saw the keys "0" and "1" and lost both the field
        /// names and the message. The status stays 422, as it was.
        /// </summary>
        public static IActionResult GenerateErrorResponse(ActionContext context)
        {
            var errors = context.ModelState
                .Where(entry => entry.Value is { Errors.Count: > 0 })
                .ToDictionary(
                    entry => entry.Key,
                    entry => entry.Value!.Errors.Select(error => error.ErrorMessage).ToArray());

            var problem = new ValidationProblemDetails(errors)
            {
                Title = "One or more validation errors occurred.",
                Status = StatusCodes.Status422UnprocessableEntity,
            };
            problem.Extensions["traceId"] = context.HttpContext.TraceIdentifier;

            return new UnprocessableEntityObjectResult(problem);
        }
    }
}
