using System.Net;

namespace AdModelShop.Tests.Integration;

/// <summary>
/// 冒煙測試：確認整個 API 能在測試環境中啟動。
/// </summary>
public class HealthCheckTests(TestWebApplicationFactory factory)
    : IClassFixture<TestWebApplicationFactory>
{
    [Fact]
    public async Task Health_ReturnsOk()
    {
        var client = factory.CreateClient();

        var response = await client.GetAsync("/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
