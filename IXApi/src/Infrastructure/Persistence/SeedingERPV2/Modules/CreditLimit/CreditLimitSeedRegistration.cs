using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Contracts;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Modules.CreditLimit;

public static class CreditLimitSeedRegistration
{
    public static IServiceCollection AddCreditLimitSeeders(this IServiceCollection services)
    {
        services.TryAddEnumerable(ServiceDescriptor.Scoped<IDataSeeder, CredManReasonTableSeeder>());
        services.TryAddEnumerable(ServiceDescriptor.Scoped<IDataSeeder, CredManParametersSeeder>());
        services.TryAddEnumerable(ServiceDescriptor.Scoped<IDataSeeder, CredManGroupSeeder>());
        services.TryAddEnumerable(ServiceDescriptor.Scoped<IDataSeeder, CredManStatusCheckSetupSeeder>());
        return services;
    }

    /// <summary>Credit limit builds on the sales example (customers and their parameters).</summary>
    public static IServiceCollection AddCreditLimitPhaseOneSeeding(this IServiceCollection services)
    {
        services.TryAddEnumerable(ServiceDescriptor.Scoped<ISeedValidator, CreditLimitPhaseOneValidator>());
        return services.AddCreditLimitSeeders();
    }
}
