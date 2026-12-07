using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;

namespace IAX.IXApi.Infrastructure.Persistence
{
    /// <summary>
    /// D365 F&amp;O data ownership. A company-specific table (SaveDataPerCompany = Yes) stores one row per company:
    /// its business key is unique per <c>DataAreaId</c>, so two companies can both hold customer C001, and a
    /// relationship to it only resolves inside the referencing row's own company. A shared table
    /// (SaveDataPerCompany = No) holds one row for the whole installation that every company reads, the way
    /// products are shared while released products (InventTable) are per company.
    /// </summary>
    public static class CompanyDataModel
    {
        /// <summary>Company-specific tables whose business key is scoped to <c>DataAreaId</c>.</summary>
        public static readonly IReadOnlySet<string> CompanyTables = new HashSet<string>(StringComparer.Ordinal)
        {
            "CustTable", "CustLedger", "CustQuotationJour", "SalesTable", "SalesPool",
            "VendTable", "VendGroup",
            "InventTable", "InventDim",
            "PaymTerm", "PaymSched", "PaymDay", "DlvMode", "DlvTerm", "MarkupTable", "PriceDiscAdmTable",
            "TaxTable", "TaxGroupHeading", "TaxItemGroupHeading", "TaxExemptCodeTable", "TaxPeriodHead", "TaxAuthorityAddress",
            "DocuType", "SysNumberSequence",
        };

        /// <summary>
        /// Shared tables: one installation-wide row set that every company reads. The workflow engine's
        /// definitions (processes, steps, activities, performers and their lookups) are application-level and
        /// shared too; workflow requests and their history stay with the company that raised them.
        /// </summary>
        public static readonly IReadOnlySet<string> SharedTables = new HashSet<string>(
            SeedingERPV2.Modules.Workflow.WorkflowTableCatalog.MasterTypes, StringComparer.Ordinal)
        {
            "Currency", "ExchangeRateType", "ExchangeRateCurrencyPair", "ExchangeRate", "UnitOfMeasure",
            "LogisticsAddressCountryRegion", "LogisticsAddressState", "LogisticsAddressCounty",
            "LogisticsAddressCity", "LogisticsAddressDistrict", "LogisticsAddressZipCode", "LogisticsLocationRole",
            "DirPersonName", "DirPartyLocationRole",
            "EcoResProduct", "EcoResDistinctProduct", "EcoResProductTranslation", "EcoResCategoryHierarchy", "EcoResCategory", "EcoResProductCategory",
            "EcoResProductLifecycleState",
            "EcoResStorageDimensionGroup", "EcoResStorageDimensionGroupFldSetup",
            "EcoResTrackingDimensionGroup", "EcoResTrackingDimensionGroupFldSetup",
            // Installation-level system definitions: application settings, report designs, workflow activities.
            "SysSettings", "ReportTemplate", "ReportTemplateVersion", "WfActivity", "WfActivityControl",
        };

        private const string DataAreaId = "DataAreaId";

        /// <summary>
        /// Moves every business key of a company-specific table to <c>(DataAreaId, key)</c> and rebuilds each
        /// relationship to it as <c>(dependent.DataAreaId, foreign key)</c>, so a reference always resolves in the
        /// referencing row's company. Unique indexes on the business key gain <c>DataAreaId</c> the same way.
        /// </summary>
        public static void ScopeBusinessKeysToCompany(IMutableModel model)
        {
            foreach (var type in model.GetEntityTypes().Where(t => t.BaseType == null && CompanyTables.Contains(t.ClrType.Name)).ToList())
            {
                var area = type.FindProperty(DataAreaId);
                if (area == null) continue;

                foreach (var key in type.GetKeys().Where(k => !k.IsPrimaryKey() && !k.Properties.Contains(area)).ToList())
                {
                    var keyProperties = key.Properties.ToList();
                    var scopedKey = type.FindKey([area, .. keyProperties]) ?? type.AddKey([area, .. keyProperties]);
                    foreach (var fk in key.GetReferencingForeignKeys().ToList())
                        Rebind(fk, scopedKey, type);
                    type.RemoveKey(keyProperties);
                }

                foreach (var index in type.GetIndexes().Where(i => i.IsUnique && !i.Properties.Any(p => p.Name.EndsWith(DataAreaId, StringComparison.Ordinal))).ToList())
                {
                    var properties = index.Properties.ToList();
                    var filter = index.GetFilter();
                    var name = index.Name;
                    type.RemoveIndex(index);
                    var scoped = name == null ? type.AddIndex([area, .. properties]) : type.AddIndex([area, .. properties], name);
                    scoped.IsUnique = true;
                    if (filter != null) scoped.SetFilter(filter);
                }
            }
        }

        /// <summary>The DataAreaId column type shared by every company key and the relationships to it.</summary>
        public const int DataAreaIdLength = 10;

        private static void Standardize(IMutableProperty area)
        {
            area.SetMaxLength(DataAreaIdLength);
            area.SetIsUnicode(true);
            area.SetColumnType($"nvarchar({DataAreaIdLength})");
        }

        private static void Rebind(IMutableForeignKey fk, IMutableKey scopedKey, IMutableEntityType principal)
        {
            var dependent = fk.DeclaringEntityType;
            var dependentArea = dependent.FindProperty(DataAreaId)
                ?? throw new InvalidOperationException(
                    $"{dependent.ClrType.Name} references company-specific {principal.ClrType.Name} but has no {DataAreaId}.");
            // A composite foreign key needs identical column types on both sides (SQL Server rejects a
            // nvarchar(4) DataAreaId pointing at a nvarchar(10) one). One table can point at several company
            // tables, so every DataAreaId in a company relationship takes the same standard type.
            Standardize(scopedKey.Properties[0]);
            Standardize(dependentArea);
            var properties = new List<IMutableProperty> { dependentArea };
            properties.AddRange(fk.Properties);

            // Repointing the relationship in place keeps its navigations, delete behavior and name.
            var required = fk.IsRequired;
            fk.SetProperties(properties, scopedKey);
            fk.IsRequired = required;
        }
    }
}
