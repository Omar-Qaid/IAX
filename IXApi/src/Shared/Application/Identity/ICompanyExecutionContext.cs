using System;

namespace IAX.IXApi.Shared.Application.Identity;

public interface ICompanyExecutionContext
{
    string GetDataAreaId();
    bool IsRequestedCompanyAuthorized();

    /// <summary>
    /// Whether the current user may read the given company's data, for a cross-company inquiry such as
    /// customer global transactions. The default allows only the company the request runs in.
    /// </summary>
    bool CanReadCompany(string dataAreaId) =>
        string.Equals(dataAreaId, GetDataAreaId(), StringComparison.OrdinalIgnoreCase);
}
