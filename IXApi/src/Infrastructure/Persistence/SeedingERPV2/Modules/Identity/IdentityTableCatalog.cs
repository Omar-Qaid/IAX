namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Identity;

/// <summary>The tables this module owns, as covered by its registered seeders.</summary>
public static class IdentityTableCatalog
{
    /// <summary>The administrator, the roles and the permission catalog an installation signs in with.</summary>
    public static IReadOnlySet<string> MasterTypes { get; } = new HashSet<string>(StringComparer.Ordinal)
    {
        "AppPermission",
        "AppRolePermission",
        "AspNetRole",
        "AspNetUser",
        "AspNetUserRole",
    };

    /// <summary>Claims, external logins and tokens are issued by the identity services at sign-in. Nothing here seeds them.</summary>
    public static IReadOnlySet<string> TransactionTypes { get; } = new HashSet<string>(StringComparer.Ordinal)
    {
        "AspNetRoleClaim",
        "AspNetUserClaim",
        "AspNetUserLogin",
        "AspNetUserToken",
    };
}
