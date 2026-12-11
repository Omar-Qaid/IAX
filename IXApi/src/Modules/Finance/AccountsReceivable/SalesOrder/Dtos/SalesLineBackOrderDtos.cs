namespace IAX.IXApi.Modules.Finance.AccountsReceivable.SalesOrder;

/// <summary>One open sales line of D365 Backorder lines (SalesLineBackOrder), with its order header.
/// Status quantities are the line's inventory transactions by issue status, in the inventory unit.</summary>
public sealed record SalesLineBackOrderRow(
    long Id, string SalesId, decimal LineNum, DateTime RequestedShipDate, DateTime? ConfirmedShipDate,
    string CustAccount, string CustomerName, string ItemId, string ItemName, string SalesCategory,
    string InventSiteId, string InventLocationId, string InventBatchId, decimal Quantity, string SalesUnit,
    decimal DeliverRemainder, decimal InvoiceRemainder, decimal Delivered, decimal Invoiced, decimal Picked,
    decimal PhysicalReserved, decimal OnOrder,
    string Telephone, string Email, string ContactPersonId, string SalesStatus, string DocumentStatus,
    string SalesType, DateTime? Deadline);
