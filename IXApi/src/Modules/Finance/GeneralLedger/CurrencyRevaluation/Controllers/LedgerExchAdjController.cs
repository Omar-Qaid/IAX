using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.CurrencyRevaluation;

/// <summary>D365 General ledger > Currencies > Foreign currency revaluation.</summary>
[ApiController]
[Route("api/v1/LedgerExchAdj")]
[DomainPermission("GeneralLedger", "JournalEntries")]
public sealed class LedgerExchAdjController(ILedgerExchAdjService service) : ControllerBase
{
    [HttpGet]
    public Task<IActionResult> List(CancellationToken ct) => RunAsync(async () => Ok(await service.ListAsync(ct)));

    /// <summary>Preview before posting: the adjustments a run would post, nothing is written.</summary>
    [HttpPost("preview")]
    public Task<IActionResult> Preview([FromBody] LedgerExchAdjRequest request, CancellationToken ct) =>
        RunAsync(async () => Ok(await service.PreviewAsync(request, ct)));

    [HttpPost]
    public Task<IActionResult> Post([FromBody] LedgerExchAdjRequest request, CancellationToken ct) =>
        RunAsync(async () =>
        {
            var row = await service.PostAsync(request, ct);
            return row is null ? Ok(new { message = "No balances needed revaluation." }) : Ok(row);
        });

    [HttpPost("{recId:long}/reverse")]
    public Task<IActionResult> Reverse(long recId, [FromBody] LedgerExchAdjReverseRequest request, CancellationToken ct) =>
        RunAsync(async () => Ok(await service.ReverseAsync(recId, request.PostingDate, ct)));

    [HttpPut("{recId:long}")]
    public Task<IActionResult> Update(long recId, [FromBody] LedgerExchAdjUpdate update, CancellationToken ct) =>
        RunAsync(async () => Ok(await service.UpdateAsync(recId, update, ct)));

    private async Task<IActionResult> RunAsync(Func<Task<IActionResult>> action)
    {
        try
        {
            return await action();
        }
        catch (SubledgerPostingException ex)
        {
            return UnprocessableEntity(new { error = ex.Message });
        }
    }
}
