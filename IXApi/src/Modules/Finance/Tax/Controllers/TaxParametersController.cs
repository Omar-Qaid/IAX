using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;
using IAX.IXApi.Api.Controllers;

namespace IAX.IXApi.Modules.Finance.Tax;

[ApiController]
[Route("api/v1/TaxParameters")]
[DomainPermission("Tax", "TaxGroups")]
public sealed class TaxParametersController(ITaxParametersService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get(CancellationToken ct)
    {
        var (result, error) = await service.GetAsync(ct);
        return this.OkOrRefuse(result, error);
    }

    [HttpPut]
    [DomainPermission("Tax", "TaxGroups", "Edit")]
    public async Task<IActionResult> Update(TaxParametersDto input, CancellationToken ct)
    {
        var (result, error) = await service.UpdateAsync(input, ct);
        return this.OkOrRefuse(result, error);
    }
}
