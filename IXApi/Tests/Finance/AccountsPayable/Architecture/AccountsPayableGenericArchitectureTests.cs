using System.IO;
using System.Linq;
using IAX.IXApi.Api.Controllers;
using IAX.IXApi.Infrastructure.Persistence.Services;
using IAX.IXApi.Modules.Finance;
using IAX.IXApi.Modules.Finance.AccountsPayable;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using IAX.IXApi.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace IAX.IXApi.Tests;

public sealed class AccountsPayableGenericArchitectureTests
{
    [Fact]
    public void Vendor_crud_controllers_use_registered_base_services()
    {
        var services = new ServiceCollection();
        services.AddFinanceModule(new ConfigurationBuilder().Build());
        foreach (var controller in new[]
        {
            typeof(VendorController),
            typeof(VendorGroupController),
            typeof(VendLedgerAccountsController),
            typeof(PurchTableController),
            typeof(PurchConfirmationController),
            typeof(VendorInvoiceController),
            typeof(ProductReceiptController),
            typeof(VendTransController),
            typeof(PurchReturnController),
            typeof(VendPaymentController)
        })
        {
            Assert.True(
                ControllerSurface.DerivesFromGenericBase(controller),
                $"{controller.Name} should derive from a generic base controller.");
            var entity = controller.BaseType!.GetGenericArguments()[0];
            var contract = controller.GetConstructors().Single().GetParameters()[0].ParameterType;
            Assert.True(typeof(IBaseService<>).MakeGenericType(entity).IsAssignableFrom(contract));
            var registration = Assert.Single(services, descriptor => descriptor.ServiceType == contract);
            Assert.NotNull(registration.ImplementationType);
            Assert.True(typeof(BaseService<>).MakeGenericType(entity)
                .IsAssignableFrom(registration.ImplementationType));
        }
    }

    [Fact]
    public void Accounts_payable_validators_use_existing_base_validator()
    {
        var validators = new[]
        {
            typeof(VendorDtoValidator),
            typeof(VendorGroupDtoValidator),
            typeof(VendLedgerAccountsDtoValidator),
            typeof(VendTransDtoValidator),
            typeof(VendTransQueryDtoValidator),
            typeof(PurchTableDtoValidator),
            typeof(VendPurchOrderJourDtoValidator),
            typeof(PurchOrderCreateDtoValidator),
            typeof(PurchLineInputDtoValidator),
            typeof(ProductReceiptPostDtoValidator),
            typeof(VendPackingSlipJourDtoValidator),
            typeof(VendorInvoicePostDtoValidator),
            typeof(VendInvoiceJourDtoValidator),
            typeof(PurchReturnCreateDtoValidator),
            typeof(PurchReturnShipDtoValidator),
            typeof(VendCreditNoteDtoValidator),
            typeof(PurchReturnDtoValidator)
        };

        foreach (var validator in validators)
        {
            Assert.Equal(typeof(IAX.IXApi.Shared.Application.Validation.BaseValidator<>), validator.BaseType?.GetGenericTypeDefinition());
        }
    }

    [Fact]
    public void Purchase_posting_services_remain_specialized_and_registered()
    {
        var services = new ServiceCollection();
        services.AddFinanceModule(new ConfigurationBuilder().Build());
        var contracts = new[]
        {
            typeof(IPurchOrderService), typeof(IPurchInventorySupplyService),
            typeof(IPurchConfirmationService), typeof(IProductReceiptService),
            typeof(IVendorInvoiceService), typeof(IPurchReturnService)
        };
        foreach (var contract in contracts)
        {
            var registration = Assert.Single(services, descriptor => descriptor.ServiceType == contract);
            Assert.NotNull(registration.ImplementationType);
            Assert.True(contract.IsAssignableFrom(registration.ImplementationType));
        }
        Assert.True(typeof(BaseController<PurchTable, PurchTableDto>).IsAssignableFrom(typeof(PurchTableController)));
        Assert.Equal(typeof(BaseController<PurchTable, PurchReturnDto>), typeof(PurchReturnController).BaseType);

        // The posted journals are read-only resources, so they are built on the read-only base and
        // have no generic write to suppress.
        Assert.True(typeof(ReadOnlyBaseController<VendPurchOrderJour, VendPurchOrderJourDto>).IsAssignableFrom(typeof(PurchConfirmationController)));
        Assert.True(typeof(ReadOnlyBaseController<VendPackingSlipJour, VendPackingSlipJourDto>).IsAssignableFrom(typeof(ProductReceiptController)));
        Assert.True(typeof(ReadOnlyBaseController<VendInvoiceJour, VendInvoiceJourDto>).IsAssignableFrom(typeof(VendorInvoiceController)));
    }

    [Fact]
    public void Purchase_journal_controllers_disable_generic_mutations()
    {
        foreach (var controller in new[]
        {
            typeof(PurchTableController),
            typeof(VendTransController),
            typeof(PurchConfirmationController),
            typeof(VendorInvoiceController),
            typeof(ProductReceiptController),
            typeof(PurchReturnController)
        })
        {
            foreach (var action in new[] { "Create", "Update", "Delete" })
            {
                Assert.False(
                    ControllerSurface.ExposesAction(controller, action),
                    $"{controller.Name} must not route {action}.");
            }
        }
    }

    [Fact]
    public void Vendor_return_controller_disables_unfiltered_generic_reads()
    {
        foreach (var action in new[] { "GetAll", "GetPaged", "GetById", "GetNumberSequence" })
        {
            var method = Assert.Single(typeof(PurchReturnController).GetMethods(), candidate =>
                candidate.Name == action && candidate.DeclaringType == typeof(PurchReturnController)
                && candidate.GetBaseDefinition().DeclaringType != typeof(PurchReturnController));
            Assert.True(method.IsDefined(typeof(NonActionAttribute), inherit: false));
        }
    }

    [Fact]
    public void Vendor_posting_configuration_preserves_existing_table_shape()
    {
        using var db = new ApplicationDbContext(new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlServer("Server=localhost;Database=ModelOnly;Integrated Security=true;TrustServerCertificate=true").Options);
        var entity = db.Model.FindEntityType(typeof(VendLedgerAccounts))!;
        Assert.Equal("VendLedgerAccounts", entity.GetTableName());
        Assert.Equal(4, entity.FindProperty(nameof(VendLedgerAccounts.DataAreaId))!.GetMaxLength());
        Assert.Equal(10, entity.FindProperty(nameof(VendLedgerAccounts.PostingProfile))!.GetMaxLength());
        Assert.Equal(20, entity.FindProperty(nameof(VendLedgerAccounts.Num))!.GetMaxLength());
        Assert.Empty(entity.GetIndexes());
        Assert.Empty(entity.GetForeignKeys());
        Assert.False(db.Database.HasPendingModelChanges());
    }

    [Fact]
    public async Task Generic_vendor_controllers_run_their_dto_validators()
    {
        var vendor = new VendorController(null!, NullLogger<VendorController>.Instance, new VendorDtoValidator());
        var group = new VendorGroupController(null!, NullLogger<VendorGroupController>.Instance, new VendorGroupDtoValidator());
        var profile = new VendLedgerAccountsController(null!, NullLogger<VendLedgerAccountsController>.Instance,
            new VendLedgerAccountsDtoValidator());

        Assert.IsType<BadRequestObjectResult>((await vendor.Create(new VendorDto())).Result);
        Assert.IsType<BadRequestObjectResult>((await group.Create(new VendorGroupDto())).Result);
        Assert.IsType<BadRequestObjectResult>((await profile.Create(new VendLedgerAccountsDto())).Result);
    }

    [Fact]
    public void Accounts_payable_features_adhere_to_seven_folder_layout()
    {
        var candidatePaths = new[]
        {
            Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "src", "Modules", "Finance", "AccountsPayable"),
            Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "..", "IXApi", "src", "Modules", "Finance", "AccountsPayable"),
            Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../IXApi/src/Modules/Finance/AccountsPayable"))
        };

        var apPath = candidatePaths.FirstOrDefault(Directory.Exists);
        if (apPath != null)
        {
            var expectedFolders = new[] { "Configuration", "Controllers", "Dtos", "Entities", "Interfaces", "Services", "Validation" };
            var featureDirs = Directory.GetDirectories(apPath);

            Assert.NotEmpty(featureDirs);
            foreach (var dir in featureDirs)
            {
                var subdirs = Directory.GetDirectories(dir).Select(Path.GetFileName).ToHashSet(StringComparer.OrdinalIgnoreCase);
                foreach (var expected in expectedFolders)
                {
                    Assert.True(subdirs.Contains(expected), $"Feature '{Path.GetFileName(dir)}' is missing folder '{expected}'.");
                }
            }
        }
    }
}
