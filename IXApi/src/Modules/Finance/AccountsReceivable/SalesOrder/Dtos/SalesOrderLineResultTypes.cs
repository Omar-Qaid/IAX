namespace IAX.IXApi.Modules.Finance.AccountsReceivable;

public enum SalesLineWriteStatus { NotFound, Invalid, Success }
/// <param name="Warning">A non-blocking message (D365 order quantity modifiers warn, they do not refuse).</param>
public sealed record SalesLineWriteResult(SalesLineWriteStatus Status, string? Error = null, object? Data = null, string? Warning = null);
