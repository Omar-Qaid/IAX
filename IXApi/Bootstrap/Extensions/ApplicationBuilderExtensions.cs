using IAX.IXApi.Infrastructure.Persistence;
using IAX.IXApi.Api.Middleware;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Execution;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Scalar.AspNetCore;
using System.Threading.Tasks;
using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Models;
using Microsoft.Extensions.Options;

namespace IAX.IXApi.Bootstrap.Extensions
{
    public static class ApplicationBuilderExtensions
    {
        public static IApplicationBuilder UseInfrastructureMiddleware(this IApplicationBuilder app)
        {
            app.UseForwardedHeaders(new ForwardedHeadersOptions
            {
                ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
            });

            app.UseMiddleware<CorrelationIdMiddleware>();
            // app.UseMiddleware<ActAsMiddleware>(); // Commented out as it was missing

            return app;
        }

        public static IApplicationBuilder UseApiDocumentation(this WebApplication app)
        {
            // .NET 9 uses app.MapOpenApi() in Program.cs
            app.MapScalarApiReference(options =>
            {
                options.Title = "Human Capital Management (HCM) API Reference";
                options.Theme = ScalarTheme.BluePlanet;
                options.DefaultHttpClient = new(ScalarTarget.JavaScript, ScalarClient.Fetch);
                options.ShowSidebar = true;
            }).AllowAnonymous();

            return app;
        }

        public static async Task InitializeDatabaseAsync(this IApplicationBuilder app)
        {
            using var scope = app.ApplicationServices.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            //await db.Database.EnsureDeletedAsync();

            var pendingMigrations = await db.Database.GetPendingMigrationsAsync();
            if (pendingMigrations.Any())
            {
                await db.Database.MigrateAsync();
            }

            // The baseline profile first: the data every installation starts with, and what the example
            // profile's configuration and master data builds on.
            // Every legal entity gets its own data (D365 SaveDataPerCompany): first the baseline, then every
            // module's configuration and master data, each stored under that company's DataAreaId. Shared
            // tables are written by the first company and reused by the next. The example runner checks each
            // module's integrity validator before it commits. Production never reaches this: Program.cs
            // refuses database initialization there.
            var companies = scope.ServiceProvider.GetRequiredService<IOptions<SeedingOptions>>().Value.Companies
                .Where(x => !string.IsNullOrWhiteSpace(x)).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
            foreach (var company in companies)
            {
                using (var baselineScope = app.ApplicationServices.CreateScope())
                    await baselineScope.ServiceProvider.GetRequiredService<BaselineSeedRunner>().RunAsync(company: company);
                await app.SeedExampleDataAsync(DateTime.UtcNow.Year, "database-initialization", company);
            }
        }

        /// <summary>
        /// Runs every module's configuration and master data: the example profile, which the baseline leaves
        /// out. It is an explicit maintenance command, never part of serving, and it migrates first so the
        /// tables it fills exist. The runner orders the seeders on their declared dependencies and runs every
        /// module's integrity validator over the combined result before it commits, so a reference one module
        /// owns and another points at is checked across the whole run.
        /// </summary>
        public static async Task<int> SeedExampleDataAsync(this IApplicationBuilder app, int fiscalYear, string actor,
            string company)
        {
            using var scope = app.ApplicationServices.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            if ((await db.Database.GetPendingMigrationsAsync()).Any()) await db.Database.MigrateAsync();
            var result = await scope.ServiceProvider.GetRequiredService<SeedRunner>()
                .RunAsync(fiscalYear, actor, company: company);
            return result.CompletedSeeders.Count;
        }
    }
}
