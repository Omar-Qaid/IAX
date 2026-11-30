using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Organization.Announcements;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.Organization;

/// <summary>
/// The company announcements an initialized installation shows on its home page. Each is keyed by its code
/// and added only when missing; an announcement an administrator edited or retired is left as it is.
/// </summary>
public sealed class AnnouncementSeeder : IDataSeeder
{
    public string Id => "ERPV2.AnnouncementSeeder";
    public IReadOnlyCollection<string> Dependencies => ["ERPV2.CompanyInfoSeeder"];

    public async Task SeedAsync(SeedContext c, CancellationToken ct)
    {
        var yearEnd = new DateTime(c.FiscalYear, 12, 31);
        var announcements = new[]
        {
            new Announcement { Code = "WELCOME", Name = "Welcome to IAX",
                Description = "Your company is set up. Review the parameters of each module before posting the first documents.",
                ExpiryDate = yearEnd },
            new Announcement { Code = "PERIOD-CLOSE", Name = "Monthly period close",
                Description = "Post all invoices and journals for the month by the third working day so the period can be closed.",
                ExpiryDate = yearEnd },
            new Announcement { Code = "YEAR-END", Name = "Fiscal year-end closing",
                Description = "Inventory close and the year-end ledger close run after the last period of the fiscal year is posted.",
                ExpiryDate = yearEnd },
        };
        foreach (var announcement in announcements)
            await c.AddMissingAsync<Announcement>(x => x.Code == announcement.Code, announcement, ct);
    }
}
