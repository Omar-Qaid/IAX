using IAX.IXApi.Modules.Finance.AccountsReceivable;
using IAX.IXApi.Modules.Finance.AccountsPayable;
using IAX.IXApi.Modules.Finance.Entities;
using IAX.IXApi.Modules.Finance.Foundation.Dimensions.AccountStructure;
using IAX.IXApi.Modules.Finance.Foundation.Dimensions.LedgerDimension;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using System.Security.Cryptography;
using System.Text;
using IAX.IXApi.Modules.Identity.Users;

namespace IAX.IXApi.Modules.Finance.Common;

/// <summary>Raised when subledger posting configuration or state prevents posting; mapped to a 422.</summary>
internal sealed class SubledgerPostingException(string message) : Exception(message);

internal sealed record SubledgerLedgerContext(Ledger Ledger, FiscalCalendarPeriod Period);

/// <summary>Which side of the trade a physical (pre-invoice) document posts for.</summary>
internal enum PhysicalPostingSide
{
    /// <summary>Product receipt against a purchase order.</summary>
    Purchase,
    /// <summary>Packing slip against a sales order.</summary>
    Revenue
}

internal enum LedgerPostingModule { Ledger, Tax, Bank, Customer, Vendor, Inventory }

/// <summary>
/// Shared AR/AP subledger posting resolution (sales invoice, credit note, customer payment, vendor
/// invoice and vendor return): ledger period, customer/vendor/inventory/tax posting accounts, sales tax codes, voucher lines
/// and the concurrency lock. Accounts are always read from configuration (D365 posting profiles).
/// </summary>
internal sealed class SubledgerPostingSupport(DbContext db)
{
    /// <summary>One application-lock namespace for every finance posting key, so unrelated keys never alias.</summary>
    private const string LockResourcePrefix = "FinancePosting:";

    public async Task<SubledgerLedgerContext> LoadLedgerContextAsync(string area, DateTime date,
        LedgerPostingModule module, string userId, CancellationToken ct)
    {
        var ledgers = await db.Set<Ledger>().AsNoTracking().Where(x => x.DataAreaId == area).Take(2).ToListAsync(ct);
        if (ledgers.Count == 0) throw new SubledgerPostingException("A ledger is required for the selected company.");
        if (ledgers.Count > 1) throw new SubledgerPostingException("Exactly one ledger is required for the selected company.");
        var ledger = ledgers[0];
        if (string.IsNullOrWhiteSpace(ledger.AccountingCurrency))
            throw new SubledgerPostingException("The ledger accounting currency is required.");
        var periods = await db.Set<FiscalCalendarPeriod>().AsNoTracking().Where(
            x => x.FiscalCalendar == ledger.FiscalCalendar && x.StartDate <= date && x.EndDate >= date && x.Type == FiscalPeriodType.Operating)
            .Take(2).ToListAsync(ct);
        if (periods.Count == 0) throw new SubledgerPostingException($"No operating fiscal period contains {date:d}.");
        if (periods.Count > 1) throw new SubledgerPostingException($"The operating fiscal period for {date:d} is ambiguous.");
        var period = periods[0];
        var statuses = await db.Set<LedgerFiscalCalendarPeriod>().AsNoTracking().Where(
            x => x.Ledger == ledger.RecId && x.FiscalCalendarPeriod == period.RecId).Take(2).ToListAsync(ct);
        if (statuses.Count > 1) throw new SubledgerPostingException($"The ledger period status for {date:d} is ambiguous.");
        var ledgerPeriod = statuses.SingleOrDefault();
        if (ledgerPeriod == null || ledgerPeriod.Status != FiscalPeriodStatus.Open)
            throw new SubledgerPostingException($"The fiscal period for {date:d} is not open.");
        if (db.Model.FindEntityType(typeof(LedgerPeriodModuleAccessControl)) != null)
        {
            var access = await db.Set<LedgerPeriodModuleAccessControl>().AsNoTracking()
                .SingleOrDefaultAsync(x => x.DataAreaId == area && x.LedgerFiscalCalendarPeriod == ledgerPeriod.RecId, ct);
            if (access != null)
            {
                var rule = module switch
                {
                    LedgerPostingModule.Ledger => (access.LedgerAccessLevel, access.LedgerUserGroupInfo),
                    LedgerPostingModule.Tax => (access.TaxAccessLevel, access.TaxUserGroupInfo),
                    LedgerPostingModule.Bank => (access.BankAccessLevel, access.BankUserGroupInfo),
                    LedgerPostingModule.Customer => (access.CustAccessLevel, access.CustUserGroupInfo),
                    LedgerPostingModule.Vendor => (access.VendAccessLevel, access.VendUserGroupInfo),
                    LedgerPostingModule.Inventory => (access.InventAccessLevel, access.InventUserGroupInfo),
                    _ => throw new SubledgerPostingException($"Unsupported fiscal-period posting module '{module}'.")
                };
                if (rule.Item1 is not (LedgerPeriodAccessLevel.All or LedgerPeriodAccessLevel.None or LedgerPeriodAccessLevel.UserGroup))
                    throw new SubledgerPostingException($"The {module} module has an invalid fiscal-period access level.");
                if (rule.Item1 == LedgerPeriodAccessLevel.None)
                    throw new SubledgerPostingException($"The {module} module is closed for the fiscal period containing {date:d}.");
                if (rule.Item1 == LedgerPeriodAccessLevel.UserGroup &&
                    (string.IsNullOrWhiteSpace(rule.Item2) || !await db.Set<AspNetUserRole>().AsNoTracking()
                        .AnyAsync(x => x.UserId == userId && x.RoleId == rule.Item2, ct)))
                    throw new SubledgerPostingException($"User '{userId}' is not in the group allowed to post {module} transactions in this period.");
            }
        }
        return new SubledgerLedgerContext(ledger, period);
    }

    public GeneralJournalEntry NewEntry(string area, string journalNumber, string voucher, DateTime date, SubledgerLedgerContext context) => new()
    {
        DataAreaId = area, JournalNumber = journalNumber, Ledger = context.Ledger.RecId,
        JournalCategory = LedgerJournalCategory.General, PostingLayer = CurrentToOperationsPostingLayer.Current,
        SubledgerVoucher = voucher, SubledgerVoucherDataAreaId = area, DocumentNumber = journalNumber,
        AccountingDate = date, DocumentDate = date,
        FiscalCalendarPeriod = context.Period.RecId, FiscalCalendarYear = context.Period.FiscalCalendarYear
    };

    /// <param name="paymentReference">
    /// The source line's payment reference. Carried onto the posted entry because a main account may
    /// require one, and because the field exists on both sides and was being dropped.
    /// </param>
    public static GeneralJournalAccountEntry AccountEntry(string area, long entryId, DimensionAttributeValueCombination dimension,
        LedgerPostingType type, decimal amount, string text, decimal qty, string currency,
        string paymentReference = "") => AccountEntry(area, entryId, dimension, type, amount, amount, amount,
            text, qty, currency, paymentReference);

    public static GeneralJournalAccountEntry AccountEntry(string area, long entryId, DimensionAttributeValueCombination dimension,
        LedgerPostingType type, decimal transactionAmount, decimal accountingAmount, decimal reportingAmount,
        string text, decimal qty, string currency, string paymentReference = "") => new()
    {
        DataAreaId = area, GeneralJournalEntry = entryId, LedgerDimension = dimension.RecId, MainAccount = dimension.MainAccount,
        LedgerAccount = dimension.DisplayValue.Length == 0 ? dimension.MainAccountValue : dimension.DisplayValue,
        Text = text, PostingType = type, TransactionCurrencyCode = currency, TransactionCurrencyAmount = transactionAmount,
        AccountingCurrencyAmount = accountingAmount, ReportingCurrencyAmount = reportingAmount, Quantity = qty,
        IsCredit = accountingAmount < 0 ? NoYes.Yes : NoYes.No, PaymentReference = paymentReference
    };

    /// <summary>Customer posting profile: Table (customer) -> Group (customer group) -> All, within the profile.</summary>
    public async Task<DimensionAttributeValueCombination> ResolveCustomerSummaryAsync(string area, string? postingProfile,
        CustTable customer, CancellationToken ct,
        Func<DimensionAttributeValueCombination, Task<DimensionAttributeValueCombination>>? applyDefaults = null)
    {
        var rule = await ResolveCustomerPostingRuleAsync(area, postingProfile, customer, ct);
        if (rule == null || rule.SummaryLedgerDimension == 0)
            throw new SubledgerPostingException($"Customer posting profile summary account is missing for customer '{customer.AccountNum}'.");
        return await LoadDimensionAsync(area, rule.SummaryLedgerDimension, "customer summary", ct, applyDefaults);
    }

    public async Task<CustLedgerAccounts?> ResolveCustomerPostingRuleAsync(string area, string? postingProfile,
        CustTable customer, CancellationToken ct)
    {
        var profile = postingProfile;
        if (string.IsNullOrWhiteSpace(profile))
            profile = await db.Set<CustParameters>().AsNoTracking().Where(x => x.DataAreaId == area)
                .Select(x => x.PostingProfile).FirstOrDefaultAsync(ct) ?? string.Empty;
        var query = db.Set<CustLedgerAccounts>().AsNoTracking().Where(x => x.DataAreaId == area);
        if (!string.IsNullOrWhiteSpace(profile))
            query = query.Where(x => x.PostingProfile == profile);
        var rules = await query.ToListAsync(ct);
        if (!string.IsNullOrWhiteSpace(profile) && rules.Count == 0)
            throw new SubledgerPostingException($"Customer posting profile '{profile}' was not found in this company.");
        return rules.Where(x => x.AccountCode == AccountCode.Table && x.Num == customer.AccountNum).OrderBy(x => x.RecId).FirstOrDefault()
            ?? rules.Where(x => x.AccountCode == AccountCode.Group && x.Num == customer.CustGroupId).OrderBy(x => x.RecId).FirstOrDefault()
            ?? rules.Where(x => x.AccountCode == AccountCode.All).OrderBy(x => x.RecId).FirstOrDefault();
    }

    /// <summary>Vendor posting profile: Table (vendor) -> Group (vendor group) -> All, within the profile.</summary>
    public async Task<DimensionAttributeValueCombination> ResolveVendorSummaryAsync(string area, VendTable vendor,
        CancellationToken ct, string? postingProfile = null, bool prepayment = false,
        Func<DimensionAttributeValueCombination, Task<DimensionAttributeValueCombination>>? applyDefaults = null)
    {
        var rule = await ResolveVendorPostingRuleAsync(area, vendor, ct, postingProfile);
        var dimension = prepayment ? rule?.ClearingLedgerDimension : rule?.SummaryLedgerDimension;
        if (dimension is null or 0)
            throw new SubledgerPostingException($"Vendor posting profile {(prepayment ? "advance" : "summary")} account is missing for vendor '{vendor.AccountNum}'.");
        return await LoadDimensionAsync(area, dimension.Value, prepayment ? "vendor advance" : "vendor summary", ct, applyDefaults);
    }

    /// <summary>
    /// The vendor posting profile line for a vendor: the vendor's own line, else its group's, else the all-vendors
    /// line (D365 search order), within the given profile or the company default from VendParameters.
    /// </summary>
    public async Task<VendLedgerAccounts?> ResolveVendorPostingRuleAsync(string area, VendTable vendor, CancellationToken ct,
        string? postingProfile = null)
    {
        // The company's default profile from VendParameters, the payable mirror of the customer
        // path. Without it every rule in the company is a candidate and two posting profiles mix.
        var profile = !string.IsNullOrWhiteSpace(postingProfile) ? postingProfile : await db.Set<VendParameters>().AsNoTracking().Where(x => x.DataAreaId == area)
            .Select(x => x.PostingProfile).FirstOrDefaultAsync(ct) ?? string.Empty;
        var rules = await db.Set<VendLedgerAccounts>().AsNoTracking().Where(x => x.DataAreaId == area).ToListAsync(ct);
        if (!string.IsNullOrWhiteSpace(profile) && !rules.Any(x => x.PostingProfile == profile))
            throw new SubledgerPostingException($"Vendor posting profile '{profile}' was not found in this company.");
        if (!string.IsNullOrWhiteSpace(profile))
            rules = rules.Where(x => x.PostingProfile == profile).ToList();
        return rules.Where(x => x.AccountCode == AccountCode.Table && x.Num == vendor.AccountNum).OrderBy(x => x.RecId).FirstOrDefault()
            ?? rules.Where(x => x.AccountCode == AccountCode.Group && x.Num == vendor.VendGroup).OrderBy(x => x.RecId).FirstOrDefault()
            ?? rules.Where(x => x.AccountCode == AccountCode.All).OrderBy(x => x.RecId).FirstOrDefault();
    }

    /// <summary>
    /// Item model group ledger policy for an item, or null when the item has no model group.
    /// The model group decides whether a document posts to the ledger at all (D365 policy fields).
    /// </summary>
    public async Task<InventModelGroup?> ResolveItemModelPolicyAsync(string area, string itemId, CancellationToken ct) =>
        await (from assignment in db.Set<InventModelGroupItem>()
               join policy in db.Set<InventModelGroup>()
                   on new { assignment.ModelGroupId, DataAreaId = assignment.ModelGroupDataAreaId }
                   equals new { policy.ModelGroupId, policy.DataAreaId }
               where assignment.ItemDataAreaId == area && assignment.ItemId == itemId
               select policy).SingleOrDefaultAsync(ct);

    /// <summary>
    /// Whether a physical document (packing slip, product receipt) posts to the ledger for this item:
    /// the model group must opt in to physical posting for the document's side, and physical on-hand
    /// posting must be enabled, because the physical entry is reversed against on-hand value.
    /// </summary>
    public async Task<bool> PostsPhysicalAsync(string area, string itemId, PhysicalPostingSide side, CancellationToken ct)
    {
        // D365 Accounts payable parameters > Post product receipt in ledger switches receipt accruals off
        // for the whole company; the item model group can only narrow it further.
        if (side == PhysicalPostingSide.Purchase && !await PostsProductReceiptInLedgerAsync(area, ct)) return false;
        // Accounts receivable parameters > Updates > Post packing slip in ledger does the same for packing slips.
        if (side == PhysicalPostingSide.Revenue && !await PostsPackingSlipInLedgerAsync(area, ct)) return false;
        var model = await ResolveItemModelPolicyAsync(area, itemId, ct);
        var opted = side == PhysicalPostingSide.Purchase ? model?.PostPhysicalPurchase : model?.PostPhysicalRevenue;
        if (opted != NoYes.Yes) return false;
        if (model!.PostOnHandPhysical != NoYes.Yes)
            throw new SubledgerPostingException($"{side} physical posting requires physical inventory ledger posting on the item model group.");
        return true;
    }

    /// <summary>
    /// VendParameters.PostPackingSlip for the company. A company without a parameter record keeps the
    /// default (Yes), which is the behaviour from before the switch existed.
    /// </summary>
    public async Task<bool> PostsProductReceiptInLedgerAsync(string area, CancellationToken ct) =>
        await db.Set<VendParameters>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.Key == 0)
            .Select(x => (NoYes?)x.PostPackingSlip)
            .FirstOrDefaultAsync(ct) != NoYes.No;

    /// <summary>CustParameters.PostPackingSlip for the company; no parameter record means Yes, as before the switch.</summary>
    public async Task<bool> PostsPackingSlipInLedgerAsync(string area, CancellationToken ct) =>
        await db.Set<CustParameters>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.Key == 0)
            .Select(x => (NoYes?)x.PostPackingSlip)
            .FirstOrDefaultAsync(ct) != NoYes.No;

    /// <summary>
    /// The bank account a Bank-type method of payment points at. D365 stores a method's payment
    /// account as a dynamic account in PaymentLedgerDimension; for a bank that is a combination with
    /// no main account whose display value is the bank account id (the same shape the journal offset
    /// lookup lists). Null when the method is not Bank-type or has no payment account.
    /// </summary>
    public async Task<string?> PaymModeBankAccountAsync(string area, LedgerJournalACType accountType,
        long? paymentLedgerDimension, CancellationToken ct)
    {
        if (accountType != LedgerJournalACType.Bank || paymentLedgerDimension is not > 0) return null;
        var combination = await db.Set<DimensionAttributeValueCombination>().AsNoTracking()
            .FirstOrDefaultAsync(x => x.RecId == paymentLedgerDimension && x.DataAreaId == area, ct)
            ?? throw new SubledgerPostingException("The method of payment's payment account was not found in this company.");
        var bankId = combination.DisplayValue;
        if (!await db.Set<BankAccountTable>().AsNoTracking().AnyAsync(x => x.DataAreaId == area && x.AccountId == bankId, ct))
            throw new SubledgerPostingException($"The method of payment's bank account '{bankId}' was not found.");
        return bankId;
    }

    /// <summary>
    /// D365 "Post financial inventory": whether the financial update of this item posts inventory
    /// value to the ledger. When it is No, the invoice still posts revenue / the vendor liability,
    /// but no inventory issue, cost of goods sold or inventory receipt value, and the inventory
    /// close adjusts the subledger only. An item without a model group is refused upstream.
    /// </summary>
    public async Task<bool> PostsFinancialInventoryAsync(string area, string itemId, CancellationToken ct) =>
        (await ResolveItemModelPolicyAsync(area, itemId, ct))?.PostOnHandFinancial != NoYes.No;

    /// <summary>
    /// Inventory posting setup. A rule is scoped on two axes: the item (Table -> Group -> All) and
    /// the customer or vendor (Table -> Group -> All). The most specific rule matching both axes
    /// wins, item axis first, which is how the setup page is organised.
    ///
    /// A caller that has no customer or vendor in context - an inventory journal or the inventory
    /// close - passes neither, and then only rules scoped to All customers/vendors can match.
    /// </summary>
    /// <param name="itemGroupId">The item's group when the caller already loaded it; resolved here otherwise.</param>
    /// <param name="custVendAccount">The vendor or customer account the document posts for, when there is one.</param>
    /// <param name="custVendGroup">That vendor's or customer's group, when the caller already loaded it.</param>
    public async Task<DimensionAttributeValueCombination> ResolveInventPostingAsync(string area, string itemId,
        InventAccountType type, CancellationToken ct, string? itemGroupId = null,
        string? custVendAccount = null, string? custVendGroup = null, long? categoryRecId = null,
        string? taxGroupId = null)
    {
        var itemGroup = itemGroupId ?? await db.Set<InventItemGroupItem>().AsNoTracking()
            .Where(x => x.ItemDataAreaId == area && x.ItemId == itemId).Select(x => x.ItemGroupId).FirstOrDefaultAsync(ct) ?? string.Empty;
        var rules = await db.Set<InventPosting>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.InventAccountType == type
                && (categoryRecId == null || x.CategoryRelation == 0 || x.CategoryRelation == categoryRecId)).ToListAsync(ct);

        // Rank: Table beats Group beats All on each axis. -1 means the rule does not match at all.
        static int Rank(TableGroupAll code, string relation, string? specific, string? group) => code switch
        {
            TableGroupAll.Table => !string.IsNullOrEmpty(specific) && relation == specific ? 2 : -1,
            TableGroupAll.Group => !string.IsNullOrEmpty(group) && relation == group ? 1 : -1,
            _ => 0
        };
        // A rule restricted to a sales tax group matches only that group and beats an unrestricted one.
        static int TaxRank(string ruleTaxGroup, string? taxGroup) =>
            string.IsNullOrEmpty(ruleTaxGroup) ? 0
            : !string.IsNullOrEmpty(taxGroup) && string.Equals(ruleTaxGroup, taxGroup, StringComparison.OrdinalIgnoreCase) ? 1 : -1;

        // Match order (most specific first): category, item axis (Table, Group, All), then the
        // customer/vendor axis (Table, Group, All), then the sales tax group.
        var ranked = rules
            .Select(x => new
            {
                Rule = x,
                Category = categoryRecId != null && x.CategoryRelation == categoryRecId,
                ItemRank = Rank(x.ItemCode, x.ItemRelation, itemId, itemGroup),
                CustVendRank = Rank(x.CustVendCode, x.CustVendRelation, custVendAccount, custVendGroup),
                TaxRank = TaxRank(x.TaxGroupId, taxGroupId)
            })
            .Where(x => x.ItemRank >= 0 && x.CustVendRank >= 0 && x.TaxRank >= 0)
            .OrderByDescending(x => x.Category).ThenByDescending(x => x.ItemRank)
            .ThenByDescending(x => x.CustVendRank).ThenByDescending(x => x.TaxRank)
            .ToList();
        var best = ranked.FirstOrDefault();
        if (best == null || best.Rule.LedgerDimension == 0)
            throw new SubledgerPostingException(
                $"Inventory posting setup is missing for {type}: item '{itemId}', item group '{itemGroup}', company '{area}'.");
        // Two rules equally specific for this transaction would make the account depend on row order.
        if (ranked.Count > 1 && ranked[1].Category == best.Category && ranked[1].ItemRank == best.ItemRank
            && ranked[1].CustVendRank == best.CustVendRank && ranked[1].TaxRank == best.TaxRank
            && ranked[1].Rule.LedgerDimension != best.Rule.LedgerDimension)
            throw new SubledgerPostingException(
                $"Inventory posting setup is ambiguous for {type}: item '{itemId}', item group '{itemGroup}', company '{area}' matches more than one rule.");
        var rule = best.Rule;
        return await LoadDimensionAsync(area, rule.LedgerDimension, type.ToString(), ct);
    }

    /// <summary>
    /// The vendor scope for inventory posting resolution: the account and its vendor group, so a
    /// posting rule scoped to one vendor or to a vendor group can match.
    /// </summary>
    public async Task<(string Account, string Group)> VendorScopeAsync(string area, string vendAccount, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(vendAccount)) return (string.Empty, string.Empty);
        var group = await db.Set<VendTable>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.AccountNum == vendAccount)
            .Select(x => x.VendGroup).FirstOrDefaultAsync(ct);
        return (vendAccount, group ?? string.Empty);
    }

    /// <summary>The customer scope for inventory posting resolution: the account and its customer group.</summary>
    public async Task<(string Account, string Group)> CustomerScopeAsync(string area, string custAccount, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(custAccount)) return (string.Empty, string.Empty);
        var group = await db.Set<CustTable>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.AccountNum == custAccount)
            .Select(x => x.CustGroupId).FirstOrDefaultAsync(ct);
        return (custAccount, group ?? string.Empty);
    }

    /// <summary>Sales tax payable account for a tax code: TaxTable.TaxAccountGroup -> TaxLedgerAccountGroup.</summary>
    public async Task<DimensionAttributeValueCombination> ResolveTaxPayableAsync(string area, string taxCode, CancellationToken ct)
    {
        var accountGroup = await db.Set<TaxTable>().AsNoTracking().Where(x => x.DataAreaId == area && x.TaxCode == taxCode)
            .Select(x => x.TaxAccountGroup).FirstOrDefaultAsync(ct);
        if (string.IsNullOrWhiteSpace(accountGroup))
            throw new SubledgerPostingException($"Sales tax code '{taxCode}' has no ledger posting group.");
        var group = await db.Set<TaxLedgerAccountGroup>().AsNoTracking()
            .FirstOrDefaultAsync(x => x.DataAreaId == area && x.TaxAccountGroup == accountGroup, ct);
        if (group?.TaxOutgoingLedgerDimension is not > 0)
            throw new SubledgerPostingException($"Sales tax payable account is missing for ledger posting group '{accountGroup}'.");
        return await LoadDimensionAsync(area, group.TaxOutgoingLedgerDimension.Value, "sales tax payable", ct);
    }

    /// <summary>
    /// The D365 TaxDirection of a posted tax row: exempt when the tax group marks the code
    /// <see cref="TaxGroupData.ExemptTax"/>, otherwise outgoing for a sale and incoming for a purchase.
    /// </summary>
    public async Task<TaxDirection> TaxDirectionAsync(string area, string taxGroup, string taxCode, bool sales,
        CancellationToken ct)
    {
        var exempt = await db.Set<TaxGroupData>().AsNoTracking().AnyAsync(x => x.DataAreaId == area
            && x.TaxGroup == taxGroup && x.TaxCode == taxCode && x.ExemptTax == NoYes.Yes, ct);
        if (exempt) return sales ? TaxDirection.TaxExemptSales : TaxDirection.TaxExemptPurchase;
        return sales ? TaxDirection.Outgoing : TaxDirection.Incoming;
    }

    /// <summary>
    /// Tax codes that apply when the customer tax group and item tax group share a code, at the rate
    /// valid on the date.
    /// <para>
    /// A code is dropped only when it has <b>no</b> <see cref="TaxData"/> row covering the date, which
    /// means it is not in force then. A code whose rate row says zero is <b>kept, at zero</b>: a
    /// zero-rated code is an ordinary configuration, and its taxable base has to be recorded so the
    /// turnover can be reported under that code. Callers must therefore expect a zero rate and must
    /// not treat it as "no tax applies" - see the zero-tax handling where each flow writes its
    /// <c>TaxTrans</c> rows.
    /// </para>
    /// <para>
    /// A code the tax group marks <see cref="TaxGroupData.ExemptTax"/> is kept <b>at rate zero</b>
    /// whatever its rate row says, as D365 does: the exempt turnover posts a zero-tax <c>TaxTrans</c>
    /// whose direction <see cref="TaxDirectionAsync"/> reports as exempt, so an exempt line stays
    /// distinguishable from an out-of-scope line, which shares no code and posts no row.
    /// </para>
    /// </summary>
    /// <summary>
    /// D365 Accounts receivable / Accounts payable parameter <c>MandatoryTaxGroup</c>: when Yes, an
    /// invoice line without a sales tax group is refused instead of posting untaxed.
    /// </summary>
    public async Task RequireTaxGroupAsync(string area, bool customer, string? taxGroup, string lineLabel, CancellationToken ct)
    {
        if (!string.IsNullOrWhiteSpace(taxGroup)) return;
        var mandatory = customer
            ? await db.Set<CustParameters>().AsNoTracking().AnyAsync(x => x.DataAreaId == area && x.MandatoryTaxGroup == NoYes.Yes, ct)
            : await db.Set<VendParameters>().AsNoTracking().AnyAsync(x => x.DataAreaId == area && x.MandatoryTaxGroup == NoYes.Yes, ct);
        if (mandatory)
            throw new SubledgerPostingException($"{lineLabel} has no sales tax group, and the {(customer ? "Accounts receivable" : "Accounts payable")} parameters make the sales tax group mandatory.");
    }

    /// <summary>
    /// D365 sales tax group "Reverse sales tax on cash discount" (TaxGroupHeading.TaxReverseOnCashDisc):
    /// the groups whose tax is reversed when a cash discount is taken, in addition to every group when
    /// TaxParameters.ReverseOnCashDisc is Yes.
    /// </summary>
    public async Task<HashSet<string>> TaxGroupsReversingOnCashDiscAsync(string area, CancellationToken ct) =>
        db.Model.FindEntityType(typeof(TaxGroupHeading)) is null ? []
            : (await db.Set<TaxGroupHeading>().AsNoTracking()
                .Where(x => x.DataAreaId == area && x.TaxReverseOnCashDisc == NoYes.Yes)
                .Select(x => x.TaxGroup).ToListAsync(ct)).ToHashSet(StringComparer.OrdinalIgnoreCase);

    public async Task<List<(string Code, decimal Rate)>> ApplicableTaxCodesAsync(string area, string taxGroup,
        string taxItemGroup, DateTime date, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(taxGroup) || string.IsNullOrWhiteSpace(taxItemGroup)) return [];
        var groupRows = await db.Set<TaxGroupData>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.TaxGroup == taxGroup)
            .Select(x => new { x.TaxCode, x.ExemptTax }).ToListAsync(ct);
        var groupCodes = groupRows.Select(x => x.TaxCode).ToList();
        var exempt = groupRows.Where(x => x.ExemptTax == NoYes.Yes).Select(x => x.TaxCode).ToHashSet();
        var itemCodes = await db.Set<TaxOnItem>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.TaxItemGroup == taxItemGroup).Select(x => x.TaxCode).ToListAsync(ct);
        var codes = groupCodes.Intersect(itemCodes).Distinct().OrderBy(x => x).ToList();
        var rates = await db.Set<TaxData>().AsNoTracking()
            .Where(x => x.DataAreaId == area && codes.Contains(x.TaxCode)).ToListAsync(ct);
        var applicable = codes.Select(code => (Code: code, Row: rates.Where(x => x.TaxCode == code
                && (x.TaxFromDate == default || x.TaxFromDate.Date <= date)
                && (x.TaxToDate == default || x.TaxToDate.Date >= date))
            .OrderByDescending(x => x.TaxFromDate).FirstOrDefault()))
            .Where(x => x.Row != null)
            .Select(x => (x.Code, exempt.Contains(x.Code) ? 0m : x.Row!.TaxValue)).ToList();
        await RefuseUncalculatedTaxOriginAsync(area, applicable.Select(x => x.Code).ToList(), ct);
        // D365 "Allow negative sales tax percentage" (TaxTable.NegativeTax): a negative rate is only
        // valid on a code that allows it.
        var negative = applicable.Where(x => x.Item2 < 0).Select(x => x.Code).ToList();
        if (negative.Count > 0)
        {
            var allowed = await db.Set<TaxTable>().AsNoTracking()
                .Where(x => x.DataAreaId == area && negative.Contains(x.TaxCode) && x.NegativeTax == NoYes.Yes)
                .Select(x => x.TaxCode).ToListAsync(ct);
            var refused = negative.Except(allowed).FirstOrDefault();
            if (refused != null)
                throw new SubledgerPostingException($"Tax code '{refused}' has a negative rate, and the code does not allow a negative sales tax percentage.");
        }
        // Sales tax group options that change the amount are not calculated; refuse them by name.
        var heading = await db.Set<TaxGroupHeading>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.TaxGroup == taxGroup)
            .Select(x => new { x.TaxGroupRounding, x.TaxReverseOnCashDisc }).FirstOrDefaultAsync(ct);
        if (heading?.TaxGroupRounding is { } rounding && rounding != TaxGroupRounding.None)
            throw new SubledgerPostingException($"Sales tax group '{taxGroup}' rounds by group ({rounding}), and only per-line 0.01 rounding is calculated.");
        return applicable;
    }

    /// <summary>
    /// Every caller applies a resolved rate as <c>net * rate / 100</c>, which is
    /// <see cref="TaxBaseType.PctPerNet"/> calculated per line with no limits and no compounding.
    /// A code configured any other way would post a <b>wrong amount</b> rather than be rejected, so
    /// each unimplemented option is refused here by name. The implemented combination is the stored
    /// default for all four fields, so no configuration that works today is affected.
    /// </summary>
    private async Task RefuseUncalculatedTaxOriginAsync(string area, List<string> codes, CancellationToken ct)
    {
        if (codes.Count == 0) return;
        var configured = await db.Set<TaxTable>().AsNoTracking()
            .Where(x => x.DataAreaId == area && codes.Contains(x.TaxCode))
            .Select(x => new { x.TaxCode, x.TaxBase, x.TaxCalcMethod, x.TaxLimitBase, x.TaxOnTax, x.TaxRoundOff, x.TaxRoundOffType, x.TaxIncludeInTax })
            .ToListAsync(ct);
        foreach (var row in configured)
        {
            if (row.TaxBase != TaxBaseType.PctPerNet)
                throw new SubledgerPostingException($"Tax code '{row.TaxCode}' has origin {row.TaxBase}, "
                    + $"and only {TaxBaseType.PctPerNet} is calculated; posting it would apply the rate to the wrong base.");
            if (row.TaxCalcMethod != TaxCalcMethod.Line)
                throw new SubledgerPostingException($"Tax code '{row.TaxCode}' is calculated on the "
                    + $"{row.TaxCalcMethod} amount, and only {TaxCalcMethod.Line} is calculated.");
            if (row.TaxLimitBase != TaxLimitBase.None)
                throw new SubledgerPostingException($"Tax code '{row.TaxCode}' has a {row.TaxLimitBase} "
                    + "tax limit, and minimum/maximum tax limits are not calculated.");
            // Tax is rounded to 0.01, normal rounding (the D365 default). Another precision or type
            // would post a different amount than the code asks for, so it is refused by name.
            if (row.TaxRoundOff is not (0m or 0.01m) || row.TaxRoundOffType != RoundingType.None)
                throw new SubledgerPostingException($"Tax code '{row.TaxCode}' rounds to {row.TaxRoundOff} ({row.TaxRoundOffType}), "
                    + "and only 0.01 normal rounding is calculated.");
            if (row.TaxIncludeInTax == NoYes.Yes)
                throw new SubledgerPostingException($"Tax code '{row.TaxCode}' includes tax in tax, which is not calculated.");
            if (!string.IsNullOrWhiteSpace(row.TaxOnTax))
                throw new SubledgerPostingException($"Tax code '{row.TaxCode}' is compounded on tax code "
                    + $"'{row.TaxOnTax}', and tax on tax is not calculated.");
        }
    }

    /// <summary>
    /// Splits a line's tax across its codes so the parts always add up to the rounded total.
    /// When every code is zero-rated the total is zero and each code takes zero, so a zero-rated
    /// line still yields one entry per code for its <c>TaxTrans</c> row.
    /// </summary>
    public static List<(string Code, decimal Tax)> AllocateTax(List<(string Code, decimal Rate)> codes, decimal lineTax)
    {
        var rate = codes.Sum(x => x.Rate);
        var result = new List<(string, decimal)>();
        // Nothing to apportion, and apportioning by a zero rate would divide by zero.
        if (rate == 0m) return codes.Select(x => (x.Code, 0m)).ToList();
        var allocated = 0m;
        for (var i = 0; i < codes.Count; i++)
        {
            var part = i == codes.Count - 1 ? lineTax - allocated
                : decimal.Round(lineTax * codes[i].Rate / rate, 2, MidpointRounding.AwayFromZero);
            allocated += part;
            result.Add((codes[i].Code, part));
        }
        return result;
    }

    /// <summary>
    /// Validated once per posting operation, so a journal with many lines loads the ledger's
    /// account structures once rather than per line.
    /// </summary>
    private AccountStructureValidator? _structures;

    /// <summary>
    /// The realized exchange gain or loss account for a currency. D365 looks for a
    /// currency-specific `CurrencyLedgerGainLossAccount` row first and falls back to the ledger's
    /// own `LedgerGainLossAccount` row. A missing account is refused, never defaulted.
    /// </summary>
    public Task<DimensionAttributeValueCombination> ResolveRealizedGainLossAsync(string area,
        long ledgerRecId, string currencyCode, bool isGain, CancellationToken ct) =>
        ResolveExchangeGainLossAsync(area, ledgerRecId, currencyCode,
            isGain ? CurrencyGainLossAccountType.RealizedGain : CurrencyGainLossAccountType.RealizedLoss,
            $"realized exchange {(isGain ? "gain" : "loss")}", ct);

    internal Task<DimensionAttributeValueCombination> ResolveUnrealizedGainLossAsync(string area,
        long ledgerRecId, string currencyCode, bool isGain, CancellationToken ct) =>
        ResolveExchangeGainLossAsync(area, ledgerRecId, currencyCode,
            isGain ? CurrencyGainLossAccountType.UnrealizedGain : CurrencyGainLossAccountType.UnrealizedLoss,
            $"unrealized exchange {(isGain ? "gain" : "loss")}", ct);

    private async Task<DimensionAttributeValueCombination> ResolveExchangeGainLossAsync(string area,
        long ledgerRecId, string currencyCode, CurrencyGainLossAccountType type, string purpose, CancellationToken ct)
    {
        var dimension = await db.Set<CurrencyLedgerGainLossAccount>().AsNoTracking()
            .Where(x => x.DataAreaId == area && x.Ledger == ledgerRecId
                && x.CurrencyCode == currencyCode && x.AccountType == type && x.LedgerDimension != 0)
            .Select(x => x.LedgerDimension).FirstOrDefaultAsync(ct);
        if (dimension == 0)
            dimension = await db.Set<LedgerGainLossAccount>().AsNoTracking()
                .Where(x => x.DataAreaId == area && x.Ledger == ledgerRecId
                    && x.AccountType == type && x.LedgerDimension != 0)
                .Select(x => x.LedgerDimension).FirstOrDefaultAsync(ct);
        if (dimension == 0)
            throw new SubledgerPostingException(
                $"No {purpose} account is configured for currency " +
                $"'{currencyCode}'. Configure it on the currency gain/loss accounts or on the ledger.");
        return await LoadDimensionAsync(area, dimension, purpose, ct);
    }

    public async Task<DimensionAttributeValueCombination> LoadDimensionAsync(string area, long recId, string purpose,
        CancellationToken ct,
        Func<DimensionAttributeValueCombination, Task<DimensionAttributeValueCombination>>? applyDefaults = null)
    {
        var dimension = await db.Set<DimensionAttributeValueCombination>().AsNoTracking()
            .FirstOrDefaultAsync(x => x.DataAreaId == area && x.RecId == recId, ct)
            ?? throw new SubledgerPostingException($"The {purpose} account references an invalid ledger dimension.");
        var valid = dimension.MainAccount > 0
            ? await db.Set<MainAccount>().AsNoTracking().AnyAsync(x => x.DataAreaId == area && x.RecId == dimension.MainAccount, ct)
            : await db.Set<MainAccount>().AsNoTracking().AnyAsync(x => x.DataAreaId == area && x.MainAccountId == dimension.MainAccountValue, ct);
        if (!valid) throw new SubledgerPostingException($"Ledger dimension '{dimension.DisplayValue}' does not reference a valid main account.");

        // Validate the combination that will post, after journal defaults and fixed values are applied.
        if (applyDefaults != null)
        {
            try { dimension = await applyDefaults(dimension); }
            catch (LedgerDimensionException ex)
            {
                throw new SubledgerPostingException($"The {purpose} account is not valid: {ex.Message}");
            }
        }
        _structures ??= new AccountStructureValidator(db);
        if (await _structures.ValidateAsync(area, dimension, ct) is { } refusal)
            throw new SubledgerPostingException($"The {purpose} account is not valid: {refusal}");
        return dimension;
    }

    public Task LockCustomerSettlementAsync(string area, string account, CancellationToken ct) =>
        LockAsync($"CustSettleOpen:{area}:{account}".ToUpperInvariant(), ct);

    public Task LockVendorSettlementAsync(string area, string account, CancellationToken ct) =>
        LockAsync($"VendSettleOpen:{area}:{account}".ToUpperInvariant(), ct);

    public async Task LockAsync(string key, CancellationToken ct)
    {
        if (db.Database.ProviderName?.Contains("SqlServer", StringComparison.OrdinalIgnoreCase) != true) return;
        var resource = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(key)));
        await using var command = db.Database.GetDbConnection().CreateCommand();
        command.Transaction = db.Database.CurrentTransaction!.GetDbTransaction();
        command.CommandText = "DECLARE @result int; EXEC @result = sys.sp_getapplock @Resource = @resource, @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 10000; SELECT @result;";
        var parameter = command.CreateParameter();
        parameter.ParameterName = "@resource";
        parameter.Value = LockResourcePrefix + resource;
        command.Parameters.Add(parameter);
        if (await command.ExecuteScalarAsync(ct) is not int code || code < 0)
            throw new SubledgerPostingException("Posting could not acquire its concurrency lock.");
    }
}
