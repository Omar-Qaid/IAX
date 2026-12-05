using System.Data;
using System.Text.Json;
using IAX.IXApi.Infrastructure.Identity;
using IAX.IXApi.Infrastructure.Persistence;
using IAX.IXApi.Infrastructure.Persistence.Repositories;
using IAX.IXApi.Modules.Finance.AccountsReceivable;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Modules.Finance.CreditLimitManagement;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Shared.Application.Identity;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

// Explicit local example only: never seeds or posts documents, never reads the production connection.
var apply = args.Contains("--apply", StringComparer.Ordinal);
if (args.Any(x => x != "--apply")) throw new ArgumentException("Only --apply is supported; omit it for a read-only preview.");
const string company = "dat";
var secretPath = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
    "Microsoft", "UserSecrets", "IAX-IXApi-development", "secrets.json");
using var secrets = JsonDocument.Parse(await File.ReadAllTextAsync(secretPath), new JsonDocumentOptions { CommentHandling = JsonCommentHandling.Skip, AllowTrailingCommas = true });
var connection = secrets.RootElement.GetProperty("ConnectionStrings:DbConnString").GetString()
    ?? throw new InvalidOperationException("Development database connection is missing.");
var target = new SqlConnectionStringBuilder(connection);
if (target.DataSource != "." || target.InitialCatalog != "ERM")
    throw new InvalidOperationException("This example only targets the verified local development database ./ERM.");
var identity = new ExampleIdentity(company);
await using var db = new ApplicationDbContext(new DbContextOptionsBuilder<ApplicationDbContext>().UseSqlServer(connection).Options, companyContext: identity);
var service = new CreditLimitService(new UnitOfWork(db), identity);
var desired = new CreditLimitParametersDto(TypeOfCreditmaxCheck.BalanceAll, NoYes.Yes, NoYes.Yes, NoYes.Yes, CreditLineErrorType.Error);
var fixtures = new[] { new Target("ARV2-dat-LOCAL", 10000m, NoYes.Yes), new Target("ARV2-dat-USD", 5000m, NoYes.Yes), new Target("FNV2-dat-CUSTOMER", 0m, NoYes.No) };
await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
var ledger = await db.Set<Ledger>().SingleAsync(x => x.DataAreaId == company);
if (ledger.AccountingCurrency != "SAR") throw new InvalidOperationException("Fixture limits require SAR accounting currency.");
var parameter = await db.Set<CustParameters>().SingleAsync(x => x.DataAreaId == company);
if (parameter.IsDeleted || !parameter.IsActive) throw new InvalidOperationException("Active AR parameters are required.");
var keys = fixtures.Select(x => x.AccountNum).ToArray();
var customers = await db.Set<CustTable>().Where(x => x.DataAreaId == company && keys.Contains(x.AccountNum)).ToListAsync();
if (customers.Count != fixtures.Length || customers.Any(x => x.IsDeleted || !x.IsActive))
    throw new InvalidOperationException("All three active seed customers must already exist; nothing will be created.");
foreach (var customer in customers)
{
    var party = await db.Set<DirPartyTable>().SingleAsync(x => x.DataAreaId == company && x.RecId == customer.Party);
    if (!party.Name.EndsWith("(Demo)", StringComparison.Ordinal)) throw new InvalidOperationException("Refusing to change a customer whose demo identity differs: " + customer.AccountNum);
}
var before = new { Parameters = (await service.GetParametersAsync(default)).Result,
    Customers = customers.OrderBy(x => x.AccountNum).Select(x => new Target(x.AccountNum, x.CreditMax, x.MandatoryCreditLimit)).ToArray() };
var countsBefore = await Counts();
if (apply)
{
    foreach (var fixture in fixtures)
    {
        var customer = customers.Single(x => x.AccountNum == fixture.AccountNum);
        customer.CreditMax = fixture.CreditMax;
        customer.MandatoryCreditLimit = fixture.MandatoryCreditLimit;
    }
    var saved = await service.UpdateParametersAsync(desired, default);
    if (saved.Error != null || saved.Result != desired) throw new InvalidOperationException(saved.Error ?? "Settings did not persist.");
}
var after = (await service.GetParametersAsync(default)).Result;
var overview = await service.CustomersAsync(default);
if (overview.Error != null) throw new InvalidOperationException(overview.Error);
if (countsBefore != await Counts()) throw new InvalidOperationException("Configuration must not create financial documents.");
var audit = new { Company = company, Database = target.InitialCatalog, AccountingCurrency = ledger.AccountingCurrency,
    Applied = apply, AtUtc = DateTime.UtcNow, Before = before, RequestedParameters = desired, RequestedCustomers = fixtures,
    AfterParameters = after, CustomerOverview = overview.Result, UnchangedDocumentCounts = countsBefore };
// Persist the pre-change snapshot before commit. A separate receipt records successful commit.
var reportDirectory = Path.Combine(AppContext.BaseDirectory, "reports");
Directory.CreateDirectory(reportDirectory);
var report = Path.Combine(reportDirectory, $"credit-limit-dat-{DateTime.UtcNow:yyyyMMdd-HHmmss}-{Guid.NewGuid():N}.json");
await File.WriteAllTextAsync(report, JsonSerializer.Serialize(audit, new JsonSerializerOptions { WriteIndented = true }));
if (apply)
{
    await transaction.CommitAsync();
    await File.WriteAllTextAsync(report + ".committed", DateTime.UtcNow.ToString("O"));
}
else await transaction.RollbackAsync();
Console.WriteLine(JsonSerializer.Serialize(new { Applied = apply, Company = company, Report = report, Parameters = after, Customers = overview.Result }));

async Task<string> Counts() => string.Join(":", await db.Set<CustTrans>().CountAsync(), await db.Set<CustTransOpen>().CountAsync(),
    await db.Set<CustInvoiceJour>().CountAsync(), await db.Set<BankAccountTrans>().CountAsync(), await db.Set<GeneralJournalEntry>().CountAsync());
sealed record Target(string AccountNum, decimal CreditMax, NoYes MandatoryCreditLimit);
sealed class ExampleIdentity(string company) : ICompanyExecutionContext, ICurrentUserService
{
    public string GetDataAreaId() => company;
    public bool IsRequestedCompanyAuthorized() => true;
    public string GetCurrentUserId() => "credit-limit-example";
    public string GetOwnerAccountId() => "credit-limit-example";
}
