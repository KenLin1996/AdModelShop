using System.Net;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Options;

namespace AdModelShop.Tests.Integration;

public class CorsTests(TestWebApplicationFactory factory) : IClassFixture<TestWebApplicationFactory>
{
    private const string AllowedOrigin = "https://shop.example.com";

    [Fact]
    public async Task Request_DefaultSettings_ReturnsNoCorsHeaders()
    {
        // 預設白名單是空的：同源部署不需要 CORS，任何跨來源呼叫都不放行
        var response = await SendWithOriginAsync(factory.CreateClient(), HttpMethod.Get, AllowedOrigin);

        Assert.False(response.Headers.Contains("Access-Control-Allow-Origin"));
    }

    [Fact]
    public async Task Request_AllowedOrigin_ReturnsAllowOriginAndExposedHeaders()
    {
        var response = await SendWithOriginAsync(CreateClientWithAllowlist(), HttpMethod.Get, AllowedOrigin);

        Assert.Equal(AllowedOrigin, Assert.Single(response.Headers.GetValues("Access-Control-Allow-Origin")));
        var exposed = string.Join(",", response.Headers.GetValues("Access-Control-Expose-Headers"));
        Assert.Contains("Location", exposed);
        Assert.Contains("Retry-After", exposed);
    }

    [Fact]
    public async Task Request_OriginNotInAllowlist_ReturnsNoCorsHeaders()
    {
        var response = await SendWithOriginAsync(CreateClientWithAllowlist(), HttpMethod.Get, "https://evil.example.com");

        Assert.False(response.Headers.Contains("Access-Control-Allow-Origin"));
    }

    [Fact]
    public async Task Preflight_AllowedOriginWithoutToken_Succeeds()
    {
        // 瀏覽器的預檢請求不會帶 token，不能被「預設需要登入」擋下
        var request = new HttpRequestMessage(HttpMethod.Options, "/api/orders");
        request.Headers.Add("Origin", AllowedOrigin);
        request.Headers.Add("Access-Control-Request-Method", "POST");
        request.Headers.Add("Access-Control-Request-Headers", "authorization,content-type,idempotency-key");

        var response = await CreateClientWithAllowlist().SendAsync(request);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(AllowedOrigin, Assert.Single(response.Headers.GetValues("Access-Control-Allow-Origin")));
        Assert.False(response.Headers.Contains("Access-Control-Allow-Credentials"));
    }

    [Theory]
    [InlineData("*")]
    [InlineData("shop.example.com")]
    [InlineData("https://shop.example.com/")]
    [InlineData("https://shop.example.com/app")]
    public void Startup_InvalidOrigin_FailsValidation(string origin)
    {
        var invalidFactory = factory.WithWebHostBuilder(builder =>
            builder.UseSetting("Cors:AllowedOrigins:0", origin));

        var exception = Assert.Throws<OptionsValidationException>(() => invalidFactory.CreateClient());
        Assert.Contains("Cors:AllowedOrigins", exception.Message);
    }

    private HttpClient CreateClientWithAllowlist() =>
        factory.WithWebHostBuilder(builder => builder.UseSetting("Cors:AllowedOrigins:0", AllowedOrigin)).CreateClient();

    private static async Task<HttpResponseMessage> SendWithOriginAsync(HttpClient client, HttpMethod method, string origin)
    {
        // /health 不需要登入，只用來檢查 CORS 標頭
        var request = new HttpRequestMessage(method, "/health");
        request.Headers.Add("Origin", origin);
        return await client.SendAsync(request);
    }
}
