using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace AdModelShop.Tests.Integration;

/// <summary>
/// 整合測試共用的測試主機。
/// 使用獨立的 Testing 環境，不讀取開發者本機的 user-secrets，測試結果不會因為誰的電腦而不同。
/// </summary>
public class TestWebApplicationFactory : WebApplicationFactory<Program>
{
    public const string SigningKey = "integration-test-signing-key-not-for-production-0123456789";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("Jwt:SigningKey", SigningKey);
    }
}
