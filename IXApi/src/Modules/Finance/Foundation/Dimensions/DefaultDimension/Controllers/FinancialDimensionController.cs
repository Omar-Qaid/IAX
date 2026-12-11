using IAX.IXApi.Shared.Application.Contracts;
using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;
using IAX.IXApi.Api.Controllers;

namespace IAX.IXApi.Modules.Finance.Foundation.Dimensions.DefaultDimension.Controllers
{
    [ApiController]
    [Route("api/v1/FinancialDimension")]
    [DomainPermission("GeneralLedger", "Dimensions")]
    public sealed class FinancialDimensionController(IFinancialDimensionService service) : ControllerBase
    {
        [HttpGet]
        public async Task<IActionResult> List(CancellationToken ct) =>
            Result(await service.ListAsync(ct));

        [HttpPost]
        public async Task<IActionResult> Create(FinancialDimensionInputDto input, CancellationToken ct) =>
            Result(await service.CreateAsync(input, ct));

        [HttpPut("{recId:long}")]
        public async Task<IActionResult> Update(long recId, FinancialDimensionInputDto input, CancellationToken ct) =>
            Result(await service.UpdateAsync(recId, input, ct));

        [HttpDelete("{recId:long}")]
        public async Task<IActionResult> Delete(long recId, CancellationToken ct) =>
            Deleted(await service.DeleteAsync(recId, ct));

        [HttpGet("{recId:long}/values")]
        public async Task<IActionResult> Values(long recId, CancellationToken ct) =>
            Result(await service.ValuesAsync(recId, ct));

        [HttpPost("{recId:long}/values")]
        public async Task<IActionResult> CreateValue(long recId, FinancialDimensionValueInputDto input, CancellationToken ct) =>
            Result(await service.CreateValueAsync(recId, input, ct));

        [HttpPut("values/{valueRecId:long}")]
        public async Task<IActionResult> UpdateValue(long valueRecId, FinancialDimensionValueInputDto input, CancellationToken ct) =>
            Result(await service.UpdateValueAsync(valueRecId, input, ct));

        [HttpDelete("values/{valueRecId:long}")]
        public async Task<IActionResult> DeleteValue(long valueRecId, CancellationToken ct) =>
            Deleted(await service.DeleteValueAsync(valueRecId, ct));

        private IActionResult Result<T>((T? Result, string? Error) outcome) where T : class
        {
            if (outcome.Result != null) return Ok(APIResponse<T>.Ok(outcome.Result));
            return outcome.Error == null ? NotFound() : this.Refuse(outcome.Error);
        }

        private IActionResult Deleted((bool Deleted, string? Error) outcome)
        {
            if (outcome.Deleted) return Ok(APIResponse<bool>.Ok(true, "Deleted successfully"));
            return outcome.Error == null ? NotFound() : this.Refuse(outcome.Error);
        }
    }
}
