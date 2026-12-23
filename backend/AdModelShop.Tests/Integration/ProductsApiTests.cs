using System.Net;
using System.Text.Json;
using static AdModelShop.Tests.Integration.HttpClientLoginExtensions;

namespace AdModelShop.Tests.Integration;

public class ProductsApiTests(TestWebApplicationFactory factory) : IClassFixture<TestWebApplicationFactory>
{
    [Theory]
    [InlineData("/api/products")]
    [InlineData("/api/products/P001")]
    public async Task Get_WithoutToken_ReturnsUnauthorized(string path)
    {
        var response = await factory.CreateClient().GetAsync(path);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetAll_LoggedIn_ReturnsAllProductsWithStatus()
    {
        var client = await factory.CreateClient().LoginAsync(MemberEmail, MemberPassword);

        using var body = await ReadJsonAsync(await client.GetAsync("/api/products"));

        var statuses = body.RootElement.EnumerateArray().ToDictionary(
            product => product.GetProperty("code").GetString()!,
            product => product.GetProperty("status").GetString());
        Assert.Equal(6, statuses.Count);
        Assert.Equal("ON_SALE", statuses["P001"]);
        Assert.Equal("NOT_ON_SALE_YET", statuses["P004"]);
        Assert.Equal("SOLD_OUT", statuses["P005"]);
        Assert.Equal("NOT_ON_SALE_YET", statuses["P006"]);
    }

    [Fact]
    public async Task GetAll_AfterSaleStarts_ShowsOnSale()
    {
        // 會調整時間，用獨立的測試主機；時間調整後再登入，token 才不會過期
        await using var isolatedFactory = new TestWebApplicationFactory();
        isolatedFactory.Time.SetUtcNow(new DateTimeOffset(2027, 1, 1, 10, 0, 0, TimeSpan.FromHours(8)));
        var client = await isolatedFactory.CreateClient().LoginAsync(MemberEmail, MemberPassword);

        using var body = await ReadJsonAsync(await client.GetAsync("/api/products"));

        var p004 = body.RootElement.EnumerateArray().Single(product => product.GetProperty("code").GetString() == "P004");
        Assert.Equal("ON_SALE", p004.GetProperty("status").GetString());
    }

    [Fact]
    public async Task GetByCode_LowerCaseCode_ReturnsProductWithRemainingLimit()
    {
        var client = await factory.CreateClient().LoginAsync(MemberEmail, MemberPassword);

        var response = await client.GetAsync("/api/products/p004");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var body = await ReadJsonAsync(response);
        Assert.Equal("P004", body.RootElement.GetProperty("code").GetString());
        Assert.Equal(0, body.RootElement.GetProperty("purchasedQuantity").GetInt32());
        Assert.Equal(2, body.RootElement.GetProperty("remainingLimit").GetInt32());
    }

    [Fact]
    public async Task GetByCode_ReturnsShippingRuleFromOptions()
    {
        var client = await factory.CreateClient().LoginAsync(MemberEmail, MemberPassword);

        using var body = await ReadJsonAsync(await client.GetAsync("/api/products/P001"));

        var shipping = body.RootElement.GetProperty("shipping");
        Assert.Equal(100m, shipping.GetProperty("fee").GetDecimal());
        Assert.Equal(2000m, shipping.GetProperty("freeThreshold").GetDecimal());
    }

    [Fact]
    public async Task GetByCode_UnknownCode_ReturnsNotFound()
    {
        var client = await factory.CreateClient().LoginAsync(MemberEmail, MemberPassword);

        var response = await client.GetAsync("/api/products/P999");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    private static async Task<JsonDocument> ReadJsonAsync(HttpResponseMessage response) =>
        JsonDocument.Parse(await response.Content.ReadAsStringAsync());
}
