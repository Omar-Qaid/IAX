namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;

/// <summary>The <c>Seeding</c> configuration section, also bound from <c>DatabaseInitialization</c>.</summary>
public sealed class SeedingOptions
{
    public const string SectionName = "Seeding";
    /// <summary>Runs the one-time imports from the configured OthersDB database.</summary>
    public bool EnableLegacyImports { get; set; }
    /// <summary>Lets the one-time imports fall back to the embedded JSON when no OthersDB connection is configured.</summary>
    public bool EnableEmbeddedFixtures { get; set; }
    public int LockTimeoutSeconds { get; set; } = 120;
    public string DefaultCompany { get; set; } = "dat";
    /// <summary>
    /// The legal entity the examples are seeded into. It is a second company on purpose: a ledger, its chart
    /// of accounts and its account structures belong to one legal entity, so the examples build their own
    /// general ledger rather than competing with the company the baseline profile sets up.
    /// </summary>
    public string ExampleCompany { get; set; } = "HBMC";
}
