using IAX.IXApi.Shared.Application.Contracts;
using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;
using IAX.IXApi.Api.Controllers;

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
            return this.EnvelopeOrRefuse(items, error);
        }

        [HttpPost]
        public async Task<IActionResult> Create(FinancialDimensionSetInputDto input, CancellationToken ct)
        {
            var (result, error) = await service.CreateAsync(input, ct);
            return this.EnvelopeOrRefuse(result, error);
        }

        [HttpPut("{recId:long}")]
        public async Task<IActionResult> Update(long recId, FinancialDimensionSetInputDto input, CancellationToken ct)
        {
            var (result, error) = await service.UpdateAsync(recId, input, ct);
            if (result != null) return Ok(APIResponse<FinancialDimensionSetDto>.Ok(result));
            return this.NotFoundOrRefuse(error);
        }

        [HttpDelete("{recId:long}")]
        public async Task<IActionResult> Delete(long recId, CancellationToken ct)
        {
            var (deleted, error) = await service.DeleteAsync(recId, ct);
            if (deleted) return Ok(APIResponse<bool>.Ok(true, "Deleted successfully"));
            return this.NotFoundOrRefuse(error);
        }
    }
}
