using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;

namespace IAX.IXApi.Modules.Finance.Foundation.Dimensions.LedgerDimension.Controllers
{
    [ApiController]
    [Route("api/v1/FinancialDimensionSet")]
    [DomainPermission("GeneralLedger", "Dimensions")]
    public sealed class FinancialDimensionSetController(IFinancialDimensionSetService service) : ControllerBase
    {
        [HttpGet]
        public async Task<IActionResult> List(CancellationToken ct)
        {
            var (items, error) = await service.ListAsync(ct);
            return items != null ? Ok(items) : UnprocessableEntity(new { error });
        }

        [HttpPost]
        public async Task<IActionResult> Create(FinancialDimensionSetInputDto input, CancellationToken ct)
        {
            var (result, error) = await service.CreateAsync(input, ct);
            return result != null ? Ok(result) : UnprocessableEntity(new { error });
        }

        [HttpPut("{recId:long}")]
        public async Task<IActionResult> Update(long recId, FinancialDimensionSetInputDto input, CancellationToken ct)
        {
            var (result, error) = await service.UpdateAsync(recId, input, ct);
            if (result != null) return Ok(result);
            return error == null ? NotFound() : UnprocessableEntity(new { error });
        }

        [HttpDelete("{recId:long}")]
        public async Task<IActionResult> Delete(long recId, CancellationToken ct)
        {
            var (deleted, error) = await service.DeleteAsync(recId, ct);
            if (deleted) return Ok(new { deleted });
            return error == null ? NotFound() : UnprocessableEntity(new { error });
        }
    }
}
