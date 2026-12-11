using IAX.IXApi.Api.Controllers;
using IAX.IXApi.Shared.Application.Contracts;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;

namespace IAX.IXApi.Modules.Finance.GeneralLedger.Bank
{
    [ApiController]
    [Route("api/v1/[controller]")]
    [DomainPermission("GeneralLedger", "Bank")]
    public class BankAccountStatementController : ReadOnlyBaseController<BankAccountStatement, BankAccountStatementDto>
    {
        private readonly IBankAccountStatementService _statementService;

        [HttpGet("reconciliations/{statementId:long}")]
        public async Task<IActionResult> Reconciliation(long statementId, CancellationToken ct)
        {
            var result = await _statementService.GetReconciliationAsync(statementId, ct);
            return result == null ? NotFound() : Ok(result);
        }

        [HttpPost("reconcile")]
        public async Task<IActionResult> Reconcile([FromBody] BankReconcileRequest request, CancellationToken ct)
        {
            var (statement, error) = await _statementService.ReconcileAsync(request.AccountId,
                request.StatementNumber, request.StatementDate, request.EndingBalance,
                request.TransactionIds ?? [], ct);
            return statement == null ? this.Refuse(error) : Ok(new
            {
                statement.RecId, statement.AccountId, statement.AccountStatementNum,
                statement.AccountStatementDate, statement.EndingBalance, statement.CurrencyCode
            });
        }

        public BankAccountStatementController(
            IBankAccountStatementService service,
            ILogger<BankAccountStatementController>? logger = null)
            : base(service, logger ?? NullLogger<BankAccountStatementController>.Instance)
        {
            _statementService = service;
        }
    }

    public sealed record BankReconcileRequest(string AccountId, string StatementNumber,
        DateTime StatementDate, decimal EndingBalance, IReadOnlyList<long>? TransactionIds);
}
