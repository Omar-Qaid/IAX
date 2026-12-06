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
        Check(await c.Rows<CredManParameters>().CountAsync(ct) == 1, $"expected one parameters row in {c.Company}.");
        var parameters = await c.RequireAsync<CredManParameters>(x => x.Key == 0, ct);
        foreach (var reason in new[] { parameters.ReleaseReasonReady, parameters.ReleaseReasonCancel, parameters.ReleaseReasonOrderModified }
                     .Where(x => !string.IsNullOrWhiteSpace(x)))
            await c.RequireAsync<CredManReasonTable>(x => x.ReasonId == reason, ct);
        foreach (var status in new[] { 3, 5, 7 })
        {
            var checkpoint = await c.RequireAsync<CredManStatusCheckSetup>(x => x.DocumentStatus == status, ct);
            Check(checkpoint.GraceDays >= 0, $"negative checkpoint grace days in {c.Company}.");
        }
        foreach (var id in new[] { "CLV2", "CLV2-LOCAL", "CLV2-USD" })
            await c.RequireAsync<CredManGroup>(x => x.GroupId == id, ct);
    }
}
