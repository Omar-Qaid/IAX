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
    /// <summary>The legal entity <c>--seed-example-data</c> fills when it is run on its own.</summary>
    public string ExampleCompany { get; set; } = "dat";
    /// <summary>
    /// The legal entities database initialization sets up. Each one gets its own baseline and its own
    /// configuration and master data, stored under its own DataAreaId (D365 SaveDataPerCompany); shared
    /// tables such as currencies, units and products are written once and read by every company.
    /// </summary>
    public string[] Companies { get; set; } = ["dat", "HBMC"];
}
