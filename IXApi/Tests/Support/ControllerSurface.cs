using IAX.IXApi.Api.Controllers;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Tests;

/// <summary>
/// Helpers for the architecture tests that pin a controller's HTTP surface.
///
/// A resource can withhold a generic write two ways: by not inheriting it, which is what
/// <see cref="ReadOnlyBaseController{TEntity, TDto}"/> is for, or by overriding it with
/// <c>[NonAction]</c>. Both leave the route unreachable, and not inheriting it is the stronger
/// of the two because an in-process caller cannot reach the member either. These helpers assert
/// the guarantee — the action is not reachable — rather than one of the two mechanisms, so a
/// controller can move between them without a test having to be rewritten.
/// </summary>
internal static class ControllerSurface
{
    private static readonly Type[] GenericBases =
    {
        typeof(BaseController<,>),
        typeof(ReadOnlyBaseController<,>),
    };

    /// <summary>True when the controller derives from one of the generic base controllers.</summary>
    internal static bool DerivesFromGenericBase(Type controller) =>
        controller.BaseType is { IsGenericType: true } baseType
        && GenericBases.Contains(baseType.GetGenericTypeDefinition());

    /// <summary>
    /// True when the controller routes <paramref name="action"/>: the member exists and is not
    /// suppressed with <c>[NonAction]</c>.
    /// </summary>
    internal static bool ExposesAction(Type controller, string action)
    {
        var candidates = controller.GetMethods().Where(method => method.Name == action).ToList();
        return candidates.Count > 0
            && !candidates.Any(method => method.IsDefined(typeof(NonActionAttribute), inherit: false));
    }
}
