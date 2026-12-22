using System.Net;
using System.Text.Json;
using AdModelShop.Api.Domain;
using AdModelShop.Api.Repositories;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using static AdModelShop.Tests.Integration.HttpClientLoginExtensions;

namespace AdModelShop.Tests.Integration;

public class GlobalExceptionHandlerTests(TestWebApplicationFactory factory) : IClassFixture<TestWebApplicationFactory>
{
    private const string SecretMessage = "connection-string=Server=db;Password=secret";

    // Development 也要測：確認開發模式下同樣不會把例外細節回給用戶端
    [Theory]
    [InlineData("Testing")]
    [InlineData("Development")]
    public async Task UnhandledException_ReturnsProblemDetailsWithoutInternalDetails(string environment)
    {
        var failingFactory = factory.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment(environment);
            builder.ConfigureTestServices(services =>
                services.Replace(ServiceDescriptor.Singleton<IProductRepository>(new FailingProductRepository())));
        });
        var client = await failingFactory.CreateClient().LoginAsync(MemberEmail, MemberPassword);

        var response = await client.GetAsync("/api/products");

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var json = await response.Content.ReadAsStringAsync();
        using var body = JsonDocument.Parse(json);
        Assert.Equal("系統發生錯誤，請稍後再試", body.RootElement.GetProperty("title").GetString());
        Assert.True(body.RootElement.TryGetProperty("traceId", out _));
        Assert.DoesNotContain("secret", json);
        Assert.DoesNotContain(nameof(FailingProductRepository), json);
    }

    private sealed class FailingProductRepository : IProductRepository
    {
        public Task<IReadOnlyList<Product>> GetAllAsync(CancellationToken cancellationToken = default) =>
            throw new InvalidOperationException(SecretMessage);

        public Task<Product?> FindByCodeAsync(string code, CancellationToken cancellationToken = default) =>
            throw new InvalidOperationException(SecretMessage);
    }
}
