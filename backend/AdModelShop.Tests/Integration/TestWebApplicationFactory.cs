using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Time.Testing;

namespace AdModelShop.Tests.Integration;

/// <summary>
/// 整合測試共用的測試主機。
/// 使用獨立的 Testing 環境，不讀取開發者本機的 user-secrets，測試結果不會因為誰的電腦而不同。
/// </summary>
public class TestWebApplicationFactory : WebApplicationFactory<Program>
{
    public const string SigningKey = "integration-test-signing-key-not-for-production-0123456789";

    // 固定在 P004 開賣（2027-01-01）之前。用真實時間的話，到了開賣日「尚未開賣」的測試就會突然失敗
    public static readonly DateTimeOffset StartTime = new(2026, 12, 22, 10, 0, 0, TimeSpan.FromHours(8));

    public FakeTimeProvider Time { get; } = new(StartTime);

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("Jwt:SigningKey", SigningKey);
        // 放寬下單限流：併發測試要測的是庫存與限購，不能被限流擋掉；限流本身另有測試
        builder.UseSetting("RateLimit:CreateOrder:TokenLimit", "100000");
        builder.UseSetting("RateLimit:CreateOrder:TokensPerPeriod", "100000");
        builder.ConfigureTestServices(services => services.Replace(ServiceDescriptor.Singleton<TimeProvider>(Time)));
    }
}
