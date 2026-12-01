using IAX.IXApi.Modules.Administration.NumberSequences;
using IAX.IXApi.Modules.Administration.Settings;

using IAX.IXApi.Shared.Domain.Reporting;

using IAX.IXApi.Modules.Administration.AuditLogs.Entities;

using IAX.IXApi.Infrastructure.Persistence.SeedingERPV2.Core.Execution;
using IAX.IXApi.Modules.Communication.Notifications.Entities;
using IAX.IXApi.Modules.Administration.BackgroundJobs.Entities;
using IAX.IXApi.Modules.Identity.Users;
using IAX.IXApi.Modules.Identity.Roles;

using IAX.IXApi.Modules.Finance.Foundation.OrganizationUnits;
using IAX.IXApi.Modules.Finance.Foundation.WorkerOrganizationAssignments;
using IAX.IXApi.Modules.Finance.Foundation.HcmWorkers;
using IAX.IXApi.Modules.Finance.Foundation.Genders;
using IAX.IXApi.Modules.Finance.Foundation.Nationalities;
using IAX.IXApi.Modules.Finance.Foundation.Departments;
using IAX.IXApi.Modules.Finance.Foundation.HcmShowrooms;

using IAX.IXApi.Modules.Finance.AccountsReceivable;





using IAX.IXApi.Modules.Workflow.Processes;
using IAX.IXApi.Modules.Workflow.Categories;
using IAX.IXApi.Modules.Workflow.Priorities;
using IAX.IXApi.Modules.Workflow.ProcessTypes;
using IAX.IXApi.Modules.Workflow.Steps;
using IAX.IXApi.Modules.Workflow.Controls;
using IAX.IXApi.Modules.Workflow.Operators;
using IAX.IXApi.Modules.Workflow.Variables;
using IAX.IXApi.Modules.Workflow.Activities;
using IAX.IXApi.Modules.Workflow.Requests;
using IAX.IXApi.Modules.Workflow.Transitions;
using IAX.IXApi.Modules.Workflow.Performers;
using IAX.IXApi.Modules.Workflow.Execution;
using IAX.IXApi.Modules.Workflow.PrintTemplates;
using IAX.IXApi.Modules.Organization.Announcements;
using IAX.IXApi.Modules.Organization.DocumentManagement.Entities;

using IAX.IXApi.Modules.Finance.Foundation.Structure;
using IAX.IXApi.Modules.Identity.Permissions;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata;
using IAX.IXApi.Infrastructure.Persistence.ModelBuilding;
using System.Linq.Expressions;
using System.Reflection.Metadata;
using IAX.IXApi.Modules.Finance.Inventory;
using IAX.IXApi.Modules.Finance.GeneralLedger;
using IAX.IXApi.Shared.Application.Identity;
using IAX.IXApi.Modules.Finance.Foundation.Occupations;
using IAX.IXApi.Modules.Finance.Inventory.InventTable;
using IAX.IXApi.Modules.Finance.Inventory.DimensionGroups.Entities;
using IAX.IXApi.Modules.Finance.Entities;

namespace IAX.IXApi.Infrastructure.Persistence
{
    public class ApplicationDbContext : IdentityDbContext<
        AspNetUser,   
        AspNetRole,      
        string,           
        AspNetUserClaim, 
        AspNetUserRole,  
        AspNetUserLogin,  
        AspNetRoleClaim, 
        AspNetUserToken  
      >
     , IAX.IXApi.Modules.Identity.Persistence.IIdentityDataContext,
       IAX.IXApi.Modules.Administration.Persistence.IAdministrationDataContext,
       IAX.IXApi.Modules.Organization.Persistence.IOrganizationDataContext,
       IAX.IXApi.Modules.Finance.Persistence.IFinanceDataContext,
       IAX.IXApi.Modules.Communication.Persistence.ICommunicationDataContext,
       IAX.IXApi.Modules.Workflow.Persistence.IWorkflowDataContext
     {
        private readonly IHttpContextAccessor? _httpContextAccessor;
        private readonly ICompanyExecutionContext? _companyContext;

        public ApplicationDbContext(
            DbContextOptions<ApplicationDbContext> options,
            IHttpContextAccessor? httpContextAccessor = null,
            ICompanyExecutionContext? companyContext = null) : base(options)
        {
            _httpContextAccessor = httpContextAccessor;
            _companyContext = companyContext;
        }

        private string? _dataAreaOverride;

        public string GetDataAreaId()
        {
            return _dataAreaOverride ?? _companyContext?.GetDataAreaId() ?? "dat";
        }

        /// <summary>
        /// Scopes this context to one company until the returned handle is disposed. Used by a trusted
        /// maintenance run, such as seeding a named legal entity at startup, where no request or background
        /// identity names the company; the company query filters and the business services then see that
        /// company's rows. Scopes do not nest.
        /// </summary>
        public IDisposable UseDataArea(string dataAreaId)
        {
            if (string.IsNullOrWhiteSpace(dataAreaId)) throw new ArgumentException("A company is required.", nameof(dataAreaId));
            if (_dataAreaOverride != null) throw new InvalidOperationException("A company scope is already active on this context.");
            _dataAreaOverride = dataAreaId;
            return new DataAreaScope(this);
        }

        private sealed class DataAreaScope(ApplicationDbContext owner) : IDisposable
        {
            public void Dispose() => owner._dataAreaOverride = null;
        }

        public async Task<long> CreateWorkerPartyAsync(
            string name,
            string nameAlias,
            string partyNumber,
            string createdBy,
            string ownerAccountId,
            CancellationToken cancellationToken = default)
        {
            var party = new IAX.IXApi.Modules.Finance.Entities.DirPartyTable
            {
                Name = name,
                NameAlias = nameAlias,
                PartyNumber = partyNumber,
                LanguageId = "en-us",
                AddressBookNames = string.Empty,
                CreatedBy = createdBy,
                OwnerAccountId = ownerAccountId,
                IsActive = IAX.IXApi.Modules.Finance.Common.NoYes.Yes
            };

            Set<IAX.IXApi.Modules.Finance.Entities.DirPartyTable>().Add(party);
            await SaveChangesAsync(cancellationToken);
            return party.RecId;
        }


        #region Global
        public DbSet<SysDataSeedLog> SysDataSeedLogs => Set<SysDataSeedLog>();
        public DbSet<SysAuditLog> SysAuditLogs => Set<SysAuditLog>();
        public DbSet<SysExceptionLog> SysExceptionLogs => Set<SysExceptionLog>();
        public DbSet<SysNumberSequence> SysNumberSequences => Set<SysNumberSequence>();
        public DbSet<SysSettings> SysSettings => Set<SysSettings>();
        public DbSet<SysUserSettings> SysUserSettings => Set<SysUserSettings>();
        #endregion

        #region Notifications
        public DbSet<SysNotification> SysNotifications => Set<SysNotification>();
        public DbSet<SysNotificationRecipient> SysNotificationRecipients => Set<SysNotificationRecipient>();
        public DbSet<SysNotificationTemplate> SysNotificationTemplates => Set<SysNotificationTemplate>();
        public DbSet<SysScheduledNotification> SysScheduledNotifications => Set<SysScheduledNotification>();
        public DbSet<SysNotificationAuditLog> SysNotificationAuditLogs => Set<SysNotificationAuditLog>();
        public DbSet<SysNotificationPreference> SysNotificationPreferences => Set<SysNotificationPreference>();
        #endregion

        #region Background Jobs
        public DbSet<BatchSettings> BatchSettings => Set<BatchSettings>();
        public DbSet<SysBackgroundJobTask> SysBackgroundJobTasks => Set<SysBackgroundJobTask>();
        public DbSet<SysBackgroundJobTaskExecution> SysBackgroundJobTaskExecutions => Set<SysBackgroundJobTaskExecution>();
        public DbSet<SysBackgroundJob> SysBackgroundJobs => Set<SysBackgroundJob>();
        public DbSet<SysBackgroundJobGroup> SysBackgroundJobGroups => Set<SysBackgroundJobGroup>();
        public DbSet<SysBackgroundJobRecurrenceCount> SysBackgroundJobRecurrenceCounts => Set<SysBackgroundJobRecurrenceCount>();
        public DbSet<SysBackgroundJobActivePeriod> BatchJobActivePeriods => Set<SysBackgroundJobActivePeriod>();
        public DbSet<SysBackgroundJobExecution> SysBackgroundJobExecutions => Set<SysBackgroundJobExecution>();
        #endregion

        #region Chat
        public DbSet<IAX.IXApi.Modules.Communication.Chat.Entities.SysChatMessage> SysChatMessages => Set<IAX.IXApi.Modules.Communication.Chat.Entities.SysChatMessage>();
        public DbSet<IAX.IXApi.Modules.Communication.Chat.Entities.SysChatReadState> SysChatReadStates => Set<IAX.IXApi.Modules.Communication.Chat.Entities.SysChatReadState>();
        #endregion

        #region Identity Users
        public DbSet<AspNetUser> AspNetUser => Set<AspNetUser>();
        public DbSet<AspNetRole> AspNetRole => Set<AspNetRole>();
        public DbSet<AspNetUserClaim> AspNetUserClaims => Set<AspNetUserClaim>();
        public DbSet<AspNetUserRole> AspNetUserRole => Set<AspNetUserRole>();
        public DbSet<AspNetUserLogin> AspNetUserLogins => Set<AspNetUserLogin>();
        public DbSet<AspNetRoleClaim> AspNetRoleClaims => Set<AspNetRoleClaim>();
        public DbSet<AspNetUserToken> AspNetUserTokens => Set<AspNetUserToken>();


        #endregion

      
        #region ًWorkflow
        public DbSet<WfDataType> WfDataTypes => Set<WfDataType>();
        public DbSet<WfPriority> WfPriorities => Set<WfPriority>();
        public DbSet<WfProcessType> WfProcessTypes => Set<WfProcessType>();
        public DbSet<WfCategory> WfCategories => Set<WfCategory>();
        public DbSet<WfActivityType> WfActivityTypes => Set<WfActivityType>();
        public DbSet<WfControl> WfControls => Set<WfControl>();
        public DbSet<WfOperator> WfOperators => Set<WfOperator>();
        public DbSet<WfRequest> WfRequests => Set<WfRequest>();
        public DbSet<WfProcess> WfProcesses => Set<WfProcess>();
        public DbSet<WfUsersProcess> WfUsersProcesses => Set<WfUsersProcess>();
        public DbSet<WfStep> WfSteps => Set<WfStep>();
        public DbSet<WfVariable> WfVariables => Set<WfVariable>();
        public DbSet<WfRequestControl> WfRequestControls => Set<WfRequestControl>();
        public DbSet<WfRequestControlsValidation> WfRequestControlsValidations => Set<WfRequestControlsValidation>();
        public DbSet<WfRequestDetail> WfRequestDetails => Set<WfRequestDetail>();
        public DbSet<WfActivity> WfActivities => Set<WfActivity>();
        public DbSet<WfActivityDetail> WfActivityDetails => Set<WfActivityDetail>();
        public DbSet<WfActivityControl> WfActivityControls => Set<WfActivityControl>();
        public DbSet<WfActivityControlsValidation> WfActivityControlsValidations => Set<WfActivityControlsValidation>();
        public DbSet<WfRequestControlsOption> WfRequestControlsOptions => Set<WfRequestControlsOption>();
        public DbSet<WfActivityControlsOption> WfActivityControlsOptions => Set<WfActivityControlsOption>();
        public DbSet<WfTransition> WfTransitions => Set<WfTransition>();
        public DbSet<WfPerformer> WfPerformers => Set<WfPerformer>();
        public DbSet<WfPerformerType> WfPerformerTypes => Set<WfPerformerType>();
        public DbSet<WfPerformerUsers> WfPerformerUsers => Set<WfPerformerUsers>();
        public DbSet<WfActivityMappingVariable> WfActivityMappingVariables => Set<WfActivityMappingVariable>();
        public DbSet<WfProcessData> WfProcessData => Set<WfProcessData>();
        public DbSet<WfProcessVariable> WfProcessVariables => Set<WfProcessVariable>();
        public DbSet<WfRequestMappingVariable> WfRequestMappingVariables => Set<WfRequestMappingVariable>();
        public DbSet<WfRequestVariable> WfRequestVariables => Set<WfRequestVariable>();
        public DbSet<WfAssignment> WfAssignments => Set<WfAssignment>();
        public DbSet<ReportTemplate> ReportTemplates => Set<ReportTemplate>();
        public DbSet<ReportTemplateVersion> ReportTemplateVersions => Set<ReportTemplateVersion>();
        public DbSet<ReportEntityVersion> ReportEntityVersions => Set<ReportEntityVersion>();
        #endregion

        #region Organization
        public DbSet<HcmDepartment> HcmDepartments => Set<HcmDepartment>();
        public DbSet<HcmOccupation> HcmOccupations => Set<HcmOccupation>();
        public DbSet<Announcement> Announcements => Set<Announcement>();
        public DbSet<DocuType> DocuTypes => Set<DocuType>();
        public DbSet<DocuValue> DocuValues => Set<DocuValue>();
        public DbSet<DocuRef> DocuRefs => Set<DocuRef>();
        public DbSet<Gender> Genders => Set<Gender>();
        public DbSet<HcmNationality> HcmNationalities => Set<HcmNationality>();
        public DbSet<OrganizationUnit> OrganizationUnits => Set<OrganizationUnit>();
        public DbSet<OrganizationRole> OrganizationRoles => Set<OrganizationRole>();
        public DbSet<OrganizationHierarchy> OrganizationHierarchies => Set<OrganizationHierarchy>();
        public DbSet<OrganizationHierarchyNode> OrganizationHierarchyNodes => Set<OrganizationHierarchyNode>();

        public DbSet<HcmWorkerOrganizationAssignment> HcmWorkerOrganizationAssignments => Set<HcmWorkerOrganizationAssignment>();
        public DbSet<HcmWorkerOrganizationAssignmentV1> HcmWorkerOrganizationAssignmentsV1 => Set<HcmWorkerOrganizationAssignmentV1>();
        public DbSet<IAX.IXApi.Modules.Finance.Foundation.WorkerShowroomAssignments.HcmWorkerShowroomAssignment> HcmWorkerShowroomAssignments => Set<IAX.IXApi.Modules.Finance.Foundation.WorkerShowroomAssignments.HcmWorkerShowroomAssignment>();
        public DbSet<HcmWorker> HcmWorkers => Set<HcmWorker>();
        public DbSet<HcmShowroom> HcmShowrooms => Set<HcmShowroom>();
        public DbSet<HcmPosition> HcmPositions => Set<HcmPosition>();
        public DbSet<HcmReportingHierarchy> HcmReportingHierarchies => Set<HcmReportingHierarchy>();
        public DbSet<HcmPositionReportingLine> HcmPositionReportingLines => Set<HcmPositionReportingLine>();

        #endregion


        #region RBAC Permissions
        public DbSet<AppPermission> AspNetPermissions => Set<AppPermission>();
        public DbSet<AppRolePermission> AspNetRolePermissions => Set<AppRolePermission>();
        #endregion

      

         #region Accounts
        public DbSet<CustGroup> CustGroups => Set<CustGroup>();
        public DbSet<CustTable> CustTables => Set<CustTable>();
        public DbSet<Currency> Currencies => Set<Currency>();
        public DbSet<ExchangeRateType> ExchangeRateTypes => Set<ExchangeRateType>();
        public DbSet<ExchangeRateCurrencyPair> ExchangeRateCurrencyPairs => Set<ExchangeRateCurrencyPair>();
        public DbSet<ExchangeRate> ExchangeRates => Set<ExchangeRate>();
        public DbSet<DlvTerm> DlvTerms => Set<DlvTerm>();
        public DbSet<DlvMode> DlvModes => Set<DlvMode>();
        public DbSet<PaymTerm> PaymTerms => Set<PaymTerm>();
        public DbSet<PaymSched> PaymScheds => Set<PaymSched>();
        public DbSet<PaymSchedLine> PaymSchedLines => Set<PaymSchedLine>();
        #endregion
        #region AccountsReceivable
        public DbSet<PriceDiscTable> PriceDiscTables => Set<PriceDiscTable>();
        public DbSet<PriceDiscGroup> PriceDiscGroups => Set<PriceDiscGroup>();
        public DbSet<PriceDiscAdmTable> PriceDiscAdmTables => Set<PriceDiscAdmTable>();
        public DbSet<PriceDiscAdmTrans> PriceDiscAdmTranses => Set<PriceDiscAdmTrans>();
        public DbSet<PriceDiscAdmName> PriceDiscAdmNames => Set<PriceDiscAdmName>();
        public DbSet<CustParameters> CustParameters => Set<CustParameters>();
        public DbSet<SalesTable> SalesTables => Set<SalesTable>();
        public DbSet<SalesQuotationTable> SalesQuotationTables => Set<SalesQuotationTable>();
        public DbSet<SalesQuotationLine> SalesQuotationLines => Set<SalesQuotationLine>();
        public DbSet<CustInvoiceJour> CustInvoiceJours => Set<CustInvoiceJour>();
        public DbSet<SalesLine> SalesLines => Set<SalesLine>();
        public DbSet<CustInvoiceTrans> CustInvoiceTrans => Set<CustInvoiceTrans>();
        public DbSet<SpecTrans> SpecTrans => Set<SpecTrans>();
        public DbSet<CustTrans> CustTrans => Set<CustTrans>();
        public DbSet<CustSettlement> CustSettlements => Set<CustSettlement>();
        public DbSet<LedgerJournalTable> LedgerJournalTables => Set<LedgerJournalTable>();
        public DbSet<LedgerJournalTrans> LedgerJournalTrans => Set<LedgerJournalTrans>();
        public DbSet<CustPackingSlipJour> CustPackingSlipJours => Set<CustPackingSlipJour>();
        public DbSet<CustPackingSlipTrans> CustPackingSlipTrans => Set<CustPackingSlipTrans>();
        public DbSet<ReturnDispositionCode> ReturnDispositionCodes => Set<ReturnDispositionCode>();
        public DbSet<ReturnReasonCode> ReturnReasonCodes => Set<ReturnReasonCode>();

        public DbSet<SalesPool> SalesPools => Set<SalesPool>();
     
        public DbSet<ContactPerson> ContactPerson => Set<ContactPerson>();

        
        
        // CUST* extended entities
        public DbSet<CustTransOpen> CustTransOpens => Set<CustTransOpen>();
        public DbSet<CustConfirmJour> CustConfirmJours => Set<CustConfirmJour>();
        public DbSet<CustConfirmTrans> CustConfirmTrans => Set<CustConfirmTrans>();
        public DbSet<CustQuotationJour> CustQuotationJours => Set<CustQuotationJour>();
        public DbSet<CustQuotationTrans> CustQuotationTrans => Set<CustQuotationTrans>();
        public DbSet<CustInvoiceTable> CustInvoiceTables => Set<CustInvoiceTable>();
        public DbSet<CustInvoiceLine> CustInvoiceLines => Set<CustInvoiceLine>();
        public DbSet<CustLedger> CustLedgers => Set<CustLedger>();
        public DbSet<CustLedgerAccounts> CustLedgerAccounts => Set<CustLedgerAccounts>();
        public DbSet<CustPaymModeTable> CustPaymModeTables => Set<CustPaymModeTable>();
        #endregion
        #region InventoryManagement
        public DbSet<EcoResProduct> EcoResProducts => Set<EcoResProduct>();
        public DbSet<EcoResDistinctProduct> EcoResDistinctProducts => Set<EcoResDistinctProduct>();
        public DbSet<EcoResProductTranslation> EcoResProductTranslations => Set<EcoResProductTranslation>();
        public DbSet<EcoResCategory> EcoResCategories => Set<EcoResCategory>();
        public DbSet<IAX.IXApi.Modules.Finance.Inventory.ProductLifecycle.Entities.EcoResProductLifecycleState> EcoResProductLifecycleStates => Set<IAX.IXApi.Modules.Finance.Inventory.ProductLifecycle.Entities.EcoResProductLifecycleState>();
        public DbSet<IAX.IXApi.Modules.Finance.Inventory.InventoryStatus.Entities.WHSInventStatus> WHSInventStatuses => Set<IAX.IXApi.Modules.Finance.Inventory.InventoryStatus.Entities.WHSInventStatus>();
        public DbSet<IAX.IXApi.Modules.Finance.Inventory.ProductCategories.Entities.EcoResCategoryHierarchy> EcoResCategoryHierarchies => Set<IAX.IXApi.Modules.Finance.Inventory.ProductCategories.Entities.EcoResCategoryHierarchy>();
        public DbSet<IAX.IXApi.Modules.Finance.Inventory.ProductCategories.Entities.EcoResProductCategory> EcoResProductCategories => Set<IAX.IXApi.Modules.Finance.Inventory.ProductCategories.Entities.EcoResProductCategory>();
        public DbSet<EcoResStorageDimensionGroup> EcoResStorageDimensionGroups => Set<EcoResStorageDimensionGroup>();
        public DbSet<EcoResStorageDimensionGroupFldSetup> EcoResStorageDimensionGroupFldSetups => Set<EcoResStorageDimensionGroupFldSetup>();
        public DbSet<EcoResStorageDimensionGroupItem> EcoResStorageDimensionGroupItems => Set<EcoResStorageDimensionGroupItem>();
        public DbSet<EcoResTrackingDimensionGroup> EcoResTrackingDimensionGroups => Set<EcoResTrackingDimensionGroup>();
        public DbSet<EcoResTrackingDimensionGroupFldSetup> EcoResTrackingDimensionGroupFldSetups => Set<EcoResTrackingDimensionGroupFldSetup>();
        public DbSet<EcoResTrackingDimensionGroupItem> EcoResTrackingDimensionGroupItems => Set<EcoResTrackingDimensionGroupItem>();
        public DbSet<InventTable> InventTables => Set<InventTable>();
        public DbSet<InventItemGroup> InventItemGroups => Set<InventItemGroup>();
        public DbSet<InventItemGroupItem> InventItemGroupItems => Set<InventItemGroupItem>();
        public DbSet<InventItemPurchSetup> InventItemPurchSetups => Set<InventItemPurchSetup>();
        public DbSet<InventItemSalesSetup> InventItemSalesSetups => Set<InventItemSalesSetup>();
        public DbSet<InventItemInventSetup> InventItemInventSetups => Set<InventItemInventSetup>();
        public DbSet<InventItemSetupSupplyType> InventItemSetupSupplyTypes => Set<InventItemSetupSupplyType>();
        public DbSet<InventModelGroup> InventModelGroups => Set<InventModelGroup>();
        public DbSet<InventModelGroupItem> InventModelGroupItems => Set<InventModelGroupItem>();
        public DbSet<InventItemBarcode> InventItemBarcodes => Set<InventItemBarcode>();
        public DbSet<InventItemPrice> InventItemPrices => Set<InventItemPrice>();
        public DbSet<InventTrans> InventTrans => Set<InventTrans>();
        public DbSet<UnitOfMeasure> UnitOfMeasures => Set<UnitOfMeasure>();
        public DbSet<UnitOfMeasureConversion> UnitOfMeasureConversions => Set<UnitOfMeasureConversion>();
        public DbSet<UnitOfMeasureBaseUnit> UnitOfMeasureBaseUnits => Set<UnitOfMeasureBaseUnit>();
        public DbSet<UnitOfMeasureInternalCode> UnitOfMeasureInternalCodes => Set<UnitOfMeasureInternalCode>();
        public DbSet<UnitOfMeasureConversionCache> UnitOfMeasureConversionCaches => Set<UnitOfMeasureConversionCache>();
        public DbSet<InventTransOrigin> InventTransOrigins => Set<InventTransOrigin>();
        public DbSet<InventTransOriginSalesLine> InventTransOriginSalesLines => Set<InventTransOriginSalesLine>();
        public DbSet<InventTransOriginPurchLine> InventTransOriginPurchLines => Set<InventTransOriginPurchLine>();

        // AccountsPayable — purchase order cycle
        public DbSet<IAX.IXApi.Modules.Finance.AccountsPayable.PurchTable> PurchTables => Set<IAX.IXApi.Modules.Finance.AccountsPayable.PurchTable>();
        public DbSet<IAX.IXApi.Modules.Finance.AccountsPayable.PurchLine> PurchLines => Set<IAX.IXApi.Modules.Finance.AccountsPayable.PurchLine>();
        public DbSet<IAX.IXApi.Modules.Finance.AccountsPayable.VendPurchOrderJour> VendPurchOrderJours => Set<IAX.IXApi.Modules.Finance.AccountsPayable.VendPurchOrderJour>();
        public DbSet<IAX.IXApi.Modules.Finance.AccountsPayable.VendPurchOrderTrans> VendPurchOrderTrans => Set<IAX.IXApi.Modules.Finance.AccountsPayable.VendPurchOrderTrans>();
        public DbSet<IAX.IXApi.Modules.Finance.AccountsPayable.VendPackingSlipJour> VendPackingSlipJours => Set<IAX.IXApi.Modules.Finance.AccountsPayable.VendPackingSlipJour>();
        public DbSet<IAX.IXApi.Modules.Finance.AccountsPayable.VendPackingSlipTrans> VendPackingSlipTrans => Set<IAX.IXApi.Modules.Finance.AccountsPayable.VendPackingSlipTrans>();
        public DbSet<IAX.IXApi.Modules.Finance.AccountsPayable.VendInvoiceJour> VendInvoiceJours => Set<IAX.IXApi.Modules.Finance.AccountsPayable.VendInvoiceJour>();
        public DbSet<IAX.IXApi.Modules.Finance.AccountsPayable.VendInvoiceTrans> VendInvoiceTrans => Set<IAX.IXApi.Modules.Finance.AccountsPayable.VendInvoiceTrans>();
        public DbSet<IAX.IXApi.Modules.Finance.AccountsPayable.VendTrans> VendTrans => Set<IAX.IXApi.Modules.Finance.AccountsPayable.VendTrans>();
        public DbSet<IAX.IXApi.Modules.Finance.AccountsPayable.VendLedgerAccounts> VendLedgerAccounts => Set<IAX.IXApi.Modules.Finance.AccountsPayable.VendLedgerAccounts>();
        public DbSet<InventSum> InventSums => Set<InventSum>();
        public DbSet<InventDim> InventDims => Set<InventDim>();
        public DbSet<InventSettlement> InventSettlements => Set<InventSettlement>();
        public DbSet<InventClosing> InventClosings => Set<InventClosing>();
        public DbSet<InventJournalTable> InventJournalTables => Set<InventJournalTable>();
        public DbSet<InventJournalTrans> InventJournalTrans => Set<InventJournalTrans>();
        public DbSet<InventSite> InventSites => Set<InventSite>();
        public DbSet<InventLocation> InventLocations => Set<InventLocation>();
        public DbSet<WMSLocation> WMSLocations => Set<WMSLocation>();
        public DbSet<InventBatch> InventBatches => Set<InventBatch>();
        public DbSet<IAX.IXApi.Modules.Finance.Entities.InventSerial> InventSerials => Set<IAX.IXApi.Modules.Finance.Entities.InventSerial>();
        public DbSet<InventPackagingGroup> InventPackagingGroups => Set<InventPackagingGroup>();
        public DbSet<InventPackagingUnit> InventPackagingUnits => Set<InventPackagingUnit>();
        


        // INVENT* extended entities
        public DbSet<InventCountJour> InventCountJours => Set<InventCountJour>();
        public DbSet<InventJournalName> InventJournalNames => Set<InventJournalName>();
        public DbSet<InventParameters> InventParameters => Set<InventParameters>();
        public DbSet<InventItemLocation> InventItemLocations => Set<InventItemLocation>();
        public DbSet<InventCountGroup> InventCountGroups => Set<InventCountGroup>();
        public DbSet<InventTableModule> InventTableModules => Set<InventTableModule>();
        #endregion

        #region GeneralLedger
        public DbSet<MainAccount> MainAccounts => Set<MainAccount>();
        public DbSet<GeneralJournalEntry> GeneralJournalEntries => Set<GeneralJournalEntry>();
        public DbSet<GeneralJournalAccountEntry> GeneralJournalAccountEntries => Set<GeneralJournalAccountEntry>();
        public DbSet<SubledgerVoucherGeneralJournalEntry> SubledgerVoucherGeneralJournalEntries => Set<SubledgerVoucherGeneralJournalEntry>();
        public DbSet<FiscalCalendar> FiscalCalendars => Set<FiscalCalendar>();
        public DbSet<FiscalCalendarYear> FiscalCalendarYears => Set<FiscalCalendarYear>();
        public DbSet<FiscalCalendarPeriod> FiscalCalendarPeriods => Set<FiscalCalendarPeriod>();
        
        // Ledger Fiscal Calendars
        public DbSet<LedgerFiscalCalendarYear> LedgerFiscalCalendarYears => Set<LedgerFiscalCalendarYear>();
        public DbSet<LedgerFiscalCalendarPeriod> LedgerFiscalCalendarPeriods => Set<LedgerFiscalCalendarPeriod>();
        
        public DbSet<LogisticsAddressState> LogisticsAddressStates => Set<LogisticsAddressState>();
        public DbSet<LogisticsAddressCountryRegion> LogisticsAddressCountryRegions => Set<LogisticsAddressCountryRegion>();
        public DbSet<LogisticsAddressCounty> LogisticsAddressCounties => Set<LogisticsAddressCounty>();
        public DbSet<LogisticsAddressCity> LogisticsAddressCities => Set<LogisticsAddressCity>();
        
        public DbSet<TaxGroupData> TaxGroupDatas => Set<TaxGroupData>();
        public DbSet<InventPosting> InventPostings => Set<InventPosting>();
        public DbSet< MarkupTable> MarkupTables => Set< MarkupTable>();
        public DbSet< MarkupTrans> MarkupTrans => Set< MarkupTrans>();

        public DbSet<Ledger> Ledgers => Set<Ledger>();
        public DbSet<BankGroup> BankGroups => Set<BankGroup>();
        public DbSet<BankAccountTable> BankAccountTables => Set<BankAccountTable>();
        public DbSet<CompanyInfo> CompanyInfos => Set<CompanyInfo>();
        public DbSet<DirPartyTable> DirPartyTables => Set<DirPartyTable>();
        public DbSet<DirPartyLocation> DirPartyLocations => Set<DirPartyLocation>();
        public DbSet<LogisticsLocation> LogisticsLocations => Set<LogisticsLocation>();
        public DbSet<LogisticsPostalAddress> LogisticsPostalAddresses => Set<LogisticsPostalAddress>();
        public DbSet<LogisticsElectronicAddress> LogisticsElectronicAddresses => Set<LogisticsElectronicAddress>();
        public DbSet<LogisticsLocationRole> LogisticsLocationRoles => Set<LogisticsLocationRole>();
        public DbSet<DirPartyLocationRole> DirPartyLocationRoles => Set<DirPartyLocationRole>();


        // LEDGER* extended entities
        public DbSet<LedgerChartOfAccounts> LedgerChartOfAccounts => Set<LedgerChartOfAccounts>();
        public DbSet<LedgerJournalName> LedgerJournalNames => Set<LedgerJournalName>();

        // Tax GL entities
        public DbSet<TaxData> TaxData => Set<TaxData>();
        public DbSet<TaxTable> TaxTables => Set<TaxTable>();
        public DbSet<TaxGroupHeading> TaxGroupHeadings => Set<TaxGroupHeading>();
        public DbSet<TaxOnItem> TaxOnItems => Set<TaxOnItem>();
        public DbSet<TaxJournalTrans> TaxJournalTrans => Set<TaxJournalTrans>();
        public DbSet<TaxTrans> TaxTrans => Set<TaxTrans>();
        public DbSet<TaxTransGeneralJournalAccountEntry> TaxTransGeneralJournalAccountEntries => Set<TaxTransGeneralJournalAccountEntry>();
        #endregion
        
        protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
        {
            base.OnConfiguring(optionsBuilder);
            
            // Suppress the pending model changes warning since we cannot generate migrations for the external ERP database
            optionsBuilder.ConfigureWarnings(warnings => 
                warnings.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.RelationalEventId.PendingModelChangesWarning));
        }

        protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
        {
            base.ConfigureConventions(configurationBuilder);

            // Default precision for every decimal column, preventing silent truncation
            // (EF's default is decimal(18,2)). Per-property HasPrecision still overrides this.
            configurationBuilder.Properties<decimal>().HavePrecision(18, 4);
        }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);
            modelBuilder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);
            modelBuilder.ApplyConfigurationsFromAssembly(typeof(IAX.IXApi.Modules.Identity.IdentityModule).Assembly);
            modelBuilder.ApplyConfigurationsFromAssembly(typeof(IAX.IXApi.Modules.Administration.AdministrationModule).Assembly);
            modelBuilder.ApplyConfigurationsFromAssembly(typeof(IAX.IXApi.Modules.Organization.OrganizationModule).Assembly);
            modelBuilder.ApplyConfigurationsFromAssembly(typeof(IAX.IXApi.Modules.Finance.FinanceModule).Assembly);
            modelBuilder.ApplyConfigurationsFromAssembly(typeof(IAX.IXApi.Modules.Communication.CommunicationModule).Assembly);
            modelBuilder.ApplyConfigurationsFromAssembly(typeof(IAX.IXApi.Modules.Workflow.WorkflowModule).Assembly);
            modelBuilder.ApplyMissingERPMappings();

            // Disable cascade delete globally
            // This prevents SQL Server error 1785 (multiple cascade paths / cycles)
            // D365FO manages cascades in application logic, not at the SQL constraint level.
            var cascadeFKs = modelBuilder.Model.GetEntityTypes()
                .SelectMany(t => t.GetForeignKeys())
                .Where(fk => !fk.IsOwnership && fk.DeleteBehavior == DeleteBehavior.Cascade);

            foreach (var fk in cascadeFKs)
            {
                fk.DeleteBehavior = DeleteBehavior.Restrict;
            }

            CompanyDataModel.ScopeBusinessKeysToCompany(modelBuilder.Model);
            SetGlobalQueryFilters(modelBuilder);
        }

        private void SetGlobalQueryFilters(ModelBuilder modelBuilder)
        {
            foreach (var entityType in modelBuilder.Model.GetEntityTypes())
            {
                // Query filters can only be defined on the root of an inheritance hierarchy (TPH).
                if (entityType.BaseType != null)
                    continue;

                Expression? filterExpression = null;
                var parameter = Expression.Parameter(entityType.ClrType, "e");

                // 1. Soft Delete Filter
                var isDeletedProp = entityType.FindProperty("IsDeleted");
                if (isDeletedProp != null && isDeletedProp.ClrType == typeof(bool))
                {
                    filterExpression = Expression.Equal(
                        Expression.Property(parameter, "IsDeleted"),
                        Expression.Constant(false)
                    );
                }

                // 2. Multi-Company Filter
                if (typeof(IMultiCompany).IsAssignableFrom(entityType.ClrType))
                {
                    var typeName = entityType.ClrType.Name;
                    var excludeFromCompanyFilter = new HashSet<string>
                    {
                        "LogisticsElectronicAddress",
                        "LogisticsPostalAddress",
                        "DirPartyLocation",
                        "LogisticsLocation",
                        "DirPartyTable",
                        "CompanyInfo"
                    };

                    if (!excludeFromCompanyFilter.Contains(typeName) && !CompanyDataModel.SharedTables.Contains(typeName))
                    {
                        var companyFilter = Expression.Equal(
                            Expression.Property(parameter, "DataAreaId"),
                            Expression.Call(Expression.Constant(this), typeof(ApplicationDbContext).GetMethod(nameof(GetDataAreaId))!)
                        );

                        filterExpression = filterExpression == null
                            ? companyFilter
                            : Expression.AndAlso(filterExpression, companyFilter);
                    }
                }

                if (filterExpression != null)
                {
                    var lambda = Expression.Lambda(filterExpression, parameter);
                    entityType.SetQueryFilter(lambda);
                }
            }
        }
    }
}



