using IAX.IXApi.Shared.Application.Querying;
using IAX.IXApi.Api.Middleware;
using IAX.IXApi.Bootstrap.Extensions;
using IAX.IXApi.Bootstrap;
using IAX.IXApi.Modules.Workflow;
using IAX.IXApi.Modules.Finance;
using IAX.IXApi.Modules.Identity;
using IAX.IXApi.Modules.Organization;
using IAX.IXApi.Modules.Communication;
using IAX.IXApi.Modules.Administration;
using Mapster;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using System.Reflection;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Registration;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using Microsoft.Extensions.Options;

const string MyAllowSpecificOrigins = "CorsPolicy";
const string RateLimitPolicyTight = "tight";

// Offline contract discovery deliberately bypasses runtime services and database startup.
if (args.FirstOrDefault() == "--export-mcp-contract")
{
    if (args.Length != 2)
        throw new ArgumentException("Usage: --export-mcp-contract <output-directory>");
    await IAX.IXApi.Bootstrap.OpenApi.McpContractExporter.ExportAsync(args[1]);
    return;
}

// The example profile is an opt-in maintenance run, so its seeders are registered only for that command.
var seedExampleData = args.Contains("--seed-example-data", StringComparer.Ordinal);
var exampleFiscalYear = int.TryParse(args.SkipWhile(x => x != "--fiscal-year").Skip(1).FirstOrDefault(),
    System.Globalization.CultureInfo.InvariantCulture, out var requestedYear) ? requestedYear : DateTime.UtcNow.Year;

var builder = WebApplication.CreateBuilder(args);

builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.AddDebug();

// 1. Infrastructure & Core Services
builder.Services.AddMemoryCache();
builder.Services.AddSingleton<IAX.IXApi.Infrastructure.Caching.ILookupCacheService, IAX.IXApi.Infrastructure.Caching.LookupCacheService>();
builder.Services.AddInfrastructure(builder.Configuration, builder.Environment.IsDevelopment());
builder.Services.AddMapster();

// 2. Modular Domain Registrations
var assembly = Assembly.GetExecutingAssembly();
builder.Services.AddApplicationServices(
    assembly,
    typeof(FinanceModule).Assembly,
    typeof(WorkflowModule).Assembly,
    typeof(CommunicationModule).Assembly,
    typeof(AdministrationModule).Assembly,
    typeof(IdentityModule).Assembly);
builder.Services.AddCommunicationModule(builder.Configuration);
builder.Services.AddAdministrationModule(builder.Configuration, assembly);
builder.Services.AddWorkflowModule(builder.Configuration);
builder.Services.AddFinanceModule(builder.Configuration);
builder.Services.AddIdentityModule(builder.Configuration);
builder.Services.AddOrganizationModule(builder.Configuration);

// 2. Security & Auth
builder.Services.AddCustomIdentity();
builder.Services.AddCustomConfigurations(builder.Configuration);
builder.Services.AddJwtAuthentication(builder.Configuration, builder.Environment.IsDevelopment());
builder.Services.AddCustomAuthorization();

// 3. API & Middleware Services
builder.Services.AddApiServices();
// Finance and the other feature controllers live in referenced module assemblies,
// not in the API host assembly. Register them as MVC application parts so their
// attribute routes are available to the running API.
builder.Services.AddControllers()
    .AddApplicationPart(typeof(FinanceModule).Assembly)
    .AddApplicationPart(typeof(WorkflowModule).Assembly)
    .AddApplicationPart(typeof(CommunicationModule).Assembly)
    .AddApplicationPart(typeof(AdministrationModule).Assembly)
    .AddApplicationPart(typeof(IdentityModule).Assembly)
    .AddApplicationPart(typeof(OrganizationModule).Assembly);
builder.Services.AddDomainServices();
builder.Services.AddCustomRateLimiter();
builder.Services.AddOutputCache(o =>
{
    o.AddPolicy("default", p => p.Expire(TimeSpan.FromSeconds(30)).SetVaryByQuery("*"));
});

// 4. CORS
string[] corsAllowedOrigins = builder.Configuration
    .GetSection("CorsAllowedOrigins")
    .Get<string[]>()
    ?.Where(origin => !string.IsNullOrWhiteSpace(origin))
    .Select(origin => origin.Trim().TrimEnd('/'))
    .Distinct(StringComparer.OrdinalIgnoreCase)
    .ToArray()
    ?? [];

if (corsAllowedOrigins.Length == 0)
{
    throw new InvalidOperationException(
        "At least one trusted origin must be configured in CorsAllowedOrigins.");
}

builder.Services.AddCors(options =>
{
    options.AddPolicy(name: MyAllowSpecificOrigins, policy =>
    {
        policy.WithOrigins(corsAllowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

builder.Services.AddTransient<CorrelationIdMiddleware>();
// SeedingERPV2 is the one source of seed data. Startup and the explicit maintenance command resolve the
// same example-profile seeders and validators, so neither carries data the other does not.
if (seedExampleData || builder.Configuration.GetValue("DatabaseInitialization:Enabled", false))
    builder.Services.AddAllModulesPhaseOneSeeding();
// builder.Services.AddTransient<CompanySelectionMiddleware>(); // Convention-based middleware is not registered in DI

var app = builder.Build();

// 1. Pipeline - Order Matters
app.UseExceptionHandler();
app.UseInfrastructureMiddleware();

if (builder.Configuration.GetValue<bool>("ApiDocumentation:Enabled"))
{
    app.MapOpenApi().AllowAnonymous();
    app.UseApiDocumentation();
}

if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}
app.UseCors(MyAllowSpecificOrigins);
app.UseWebSockets();
app.UseAuthentication();
app.UseMiddleware<CompanySelectionMiddleware>();
app.UseAuthorization();
app.UseRateLimiter();
app.UseOutputCache();
app.UseResponseCompression();
app.UseRequestDecompression();

// 2. Endpoints
app.MapControllers().RequireRateLimiting(RateLimitPolicyTight);
app.MapHub<IAX.IXApi.Infrastructure.Realtime.SysRealtimeHub>("/hubs/realtime");
app.MapHub<IAX.IXApi.Infrastructure.Realtime.SysChatHub>("/hubs/chat");
app.MapHealthChecks("/health").AllowAnonymous();

// Explicit maintenance command: seed every module's configuration and master data, then exit without serving.
if (seedExampleData)
{
    if (app.Environment.IsProduction())
        throw new InvalidOperationException("--seed-example-data cannot run in the Production environment.");
    var exampleCompany = app.Services.GetRequiredService<IOptions<SeedingOptions>>().Value.ExampleCompany;
    var seeded = await app.SeedExampleDataAsync(exampleFiscalYear, "seed-example-data", exampleCompany);
    app.Logger.LogInformation("Example profile completed {SeederCount} seeders in {Company}.", seeded, exampleCompany);
    return;
}

// 3. Data Initialization
if (builder.Configuration.GetValue("DatabaseInitialization:Enabled", false))
{
    if (app.Environment.IsProduction())
    {
        throw new InvalidOperationException(
            "DatabaseInitialization:Enabled cannot be true in the Production environment.");
    }

    await app.InitializeDatabaseAsync();
}

app.Run();

