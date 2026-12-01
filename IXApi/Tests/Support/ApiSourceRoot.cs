using System.Runtime.CompilerServices;

namespace IAX.IXApi.Tests;

/// <summary>
/// Locates the IXApi project folder from the calling test's source file, so tests that read source or settings
/// files work wherever the test assembly is built (bin, an isolated output folder or a CI artifact directory).
/// </summary>
internal static class ApiSourceRoot
{
    public static string Find([CallerFilePath] string callerFile = "")
    {
        for (var directory = new FileInfo(callerFile).Directory; directory is not null; directory = directory.Parent)
            if (File.Exists(Path.Combine(directory.FullName, "IXApi.csproj")))
                return directory.FullName;
        throw new DirectoryNotFoundException("Could not locate the IXApi project root from " + callerFile + ".");
    }
}
