using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using IAX.IXApi.Modules.Finance.Entities;
using Microsoft.EntityFrameworkCore;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.CreditLimit;

/// <summary>Validate the credit limit setup before the seed is committed.</summary>
public sealed class CreditLimitPhaseOneValidator : ISeedValidator
{
    public async Task ValidateAsync(SeedContext c, CancellationToken ct)
    {
        static void Check(bool valid, string message)
        {
            if (!valid) throw new InvalidOperationException("Credit limit phase-one integrity: " + message);
        }
        var parameters = await c.RequireAsync<CredManParameters>(x => x.Key == 0, ct);
        foreach (var reason in new[] { parameters.ReleaseReasonReady, parameters.ReleaseReasonCancel, parameters.ReleaseReasonOrderModified }
                     .Where(x => !string.IsNullOrWhiteSpace(x)))
            Check(await c.Rows<CredManReasonTable>().AnyAsync(x => x.ReasonId == reason, ct),
                $"release reason {reason} in {c.Company} has no credit management reason.");
        Check(await c.Rows<CredManStatusCheckSetup>().CountAsync(ct) >= 3, $"credit check points are missing in {c.Company}.");
        await c.RequireAsync<CredManGroup>(x => x.GroupId == "CLV2", ct);
    }
}
