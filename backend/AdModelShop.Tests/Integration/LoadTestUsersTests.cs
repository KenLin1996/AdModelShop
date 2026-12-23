using System.Net;
using System.Net.Http.Json;
using AdModelShop.Api.Repositories;
using Microsoft.AspNetCore.Hosting;

namespace AdModelShop.Tests.Integration;

public class LoadTestUsersTests(TestWebApplicationFactory factory) : IClassFixture<TestWebApplicationFactory>
{
    [Theory]
    [InlineData("loadtest0001@example.com")]
    [InlineData("loadtest1000@example.com")]
    public async Task Login_LoadTestEnvironment_LoadTestUserCanLogin(string email)
    {
        var client = factory.WithWebHostBuilder(builder => builder.UseEnvironment("LoadTest")).CreateClient();

        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password = SeedData.LoadTestPassword });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    // 公開密碼的帳號不能出現在其他環境
    [Theory]
    [InlineData("Testing")]
    [InlineData("Development")]
    [InlineData("Production")]
    public async Task Login_OtherEnvironments_LoadTestUserDoesNotExist(string environment)
    {
        var client = factory.WithWebHostBuilder(builder => builder.UseEnvironment(environment)).CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/auth/login", new { email = "loadtest0001@example.com", password = SeedData.LoadTestPassword });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
