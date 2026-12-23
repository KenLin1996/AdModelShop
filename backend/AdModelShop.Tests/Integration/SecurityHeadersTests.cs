using System.Net;
using AdModelShop.Api.Domain;
using AdModelShop.Api.Repositories;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using static AdModelShop.Tests.Integration.HttpClientLoginExtensions;

namespace AdModelShop.Tests.Integration;

public class SecurityHeadersTests(TestWebApplicationFactory factory) : IClassFixture<TestWebApplicationFactory>
{
    [Theory]
    [InlineData("/health", HttpStatusCode.OK)]
    // 未登入被擋下的回應也要帶
    [InlineData("/api/products", HttpStatusCode.Unauthorized)]
    public async Task Response_HasSecurityHeaders(string path, HttpStatusCode expectedStatus)
    {
        var response = await factory.CreateClient().GetAsync(path);

        Assert.Equal(expectedStatus, response.StatusCode);
        AssertSecurityHeaders(response);
    }

    [Fact]
    public async Task UnhandledException_ErrorResponseStillHasSecurityHeaders()
    {
        var failingFactory = factory.WithWebHostBuilder(builder =>
            builder.ConfigureTestServices(services =>
                services.Replace(ServiceDescriptor.Singleton<IProductRepository>(new FailingProductRepository()))));
        var client = await failingFactory.CreateClient().LoginAsync(MemberEmail, MemberPassword);

        var response = await client.GetAsync("/api/products");

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        AssertSecurityHeaders(response);
    }

    private static void AssertSecurityHeaders(HttpResponseMessage response)
    {
        Assert.Equal("nosniff", Header(response, "X-Content-Type-Options"));
        Assert.Equal("DENY", Header(response, "X-Frame-Options"));
        Assert.Equal("frame-ancestors 'none'", Header(response, "Content-Security-Policy"));
        Assert.Equal("no-referrer", Header(response, "Referrer-Policy"));
        Assert.Equal("no-store", Header(response, "Cache-Control"));
    }

    // Cache-Control 等標頭依 .NET 的分類可能放在 Content.Headers，兩邊都找
    private static string? Header(HttpResponseMessage response, string name) =>
        response.Headers.TryGetValues(name, out var values) || response.Content.Headers.TryGetValues(name, out values)
            ? string.Join(", ", values)
            : null;

    private sealed class FailingProductRepository : IProductRepository
    {
        public Task<IReadOnlyList<Product>> GetAllAsync(CancellationToken cancellationToken = default) =>
            throw new InvalidOperationException("測試用的錯誤");

        public Task<Product?> FindByCodeAsync(string code, CancellationToken cancellationToken = default) =>
            throw new InvalidOperationException("測試用的錯誤");
    }
}
