using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using static AdModelShop.Tests.Integration.HttpClientLoginExtensions;

namespace AdModelShop.Tests.Integration;

public class OrderValidationApiTests(TestWebApplicationFactory factory) : IClassFixture<TestWebApplicationFactory>
{
    private const string ValidatePath = "/api/orders/validate";

    [Fact]
    public async Task Validate_WithoutToken_ReturnsUnauthorized()
    {
        var response = await factory.CreateClient().PostAsJsonAsync(ValidatePath, new { productCode = "P001", quantity = 1 });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Validate_ValidOrderAboveThreshold_ReturnsSummaryWithFreeShipping()
    {
        var client = await factory.CreateClient().LoginAsync(VipEmail, VipPassword);

        var response = await client.PostAsJsonAsync(ValidatePath, new { productCode = "P001", quantity = 2 });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var body = await ReadJsonAsync(response);
        var summary = body.RootElement;
        Assert.Equal(1200m, summary.GetProperty("unitPrice").GetDecimal());
        Assert.Equal(2400m, summary.GetProperty("subtotal").GetDecimal());
        Assert.Equal(0m, summary.GetProperty("shippingFee").GetDecimal());
        Assert.Equal(2400m, summary.GetProperty("total").GetDecimal());
        Assert.Equal(3, summary.GetProperty("remainingLimit").GetInt32());
    }

    [Fact]
    public async Task Validate_ValidOrderBelowThreshold_AddsShippingFee()
    {
        var client = await factory.CreateClient().LoginAsync(VipEmail, VipPassword);

        using var body = await ReadJsonAsync(await client.PostAsJsonAsync(ValidatePath, new { productCode = "P002", quantity = 1 }));

        Assert.Equal(100m, body.RootElement.GetProperty("shippingFee").GetDecimal());
        Assert.Equal(1080m, body.RootElement.GetProperty("total").GetDecimal());
    }

    [Theory]
    [InlineData(MemberEmail, MemberPassword, "P003", 1, "MEMBER_ONLY")]
    [InlineData(MemberEmail, MemberPassword, "P004", 1, "NOT_ON_SALE_YET")]
    [InlineData(VipEmail, VipPassword, "P005", 1, "SOLD_OUT")]
    [InlineData(VipEmail, VipPassword, "P001", 4, "PURCHASE_LIMIT_EXCEEDED")]
    [InlineData(VipEmail, VipPassword, "P999", 1, "PRODUCT_NOT_FOUND")]
    public async Task Validate_RuleViolated_ReturnsUnprocessableEntityWithCode(
        string email, string password, string productCode, int quantity, string expectedCode)
    {
        var client = await factory.CreateClient().LoginAsync(email, password);

        var response = await client.PostAsJsonAsync(ValidatePath, new { productCode, quantity });

        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
        Assert.Contains(expectedCode, await ReadErrorCodesAsync(response));
    }

    [Fact]
    public async Task Validate_MultipleViolations_ReturnsAllCodes()
    {
        var client = await factory.CreateClient().LoginAsync(MemberEmail, MemberPassword);

        var response = await client.PostAsJsonAsync(ValidatePath, new { productCode = "P004", quantity = 3 });

        Assert.Equal(["NOT_ON_SALE_YET", "PURCHASE_LIMIT_EXCEEDED"], await ReadErrorCodesAsync(response));
    }

    // 前端依「永遠買不到優先」挑一個原因顯示，前提是後端把所有原因都回傳
    [Fact]
    public async Task Validate_VipOnlyProductNotOnSaleForMember_ReturnsBothCodes()
    {
        var client = await factory.CreateClient().LoginAsync(MemberEmail, MemberPassword);

        var response = await client.PostAsJsonAsync(ValidatePath, new { productCode = "P006", quantity = 1 });

        Assert.Equal(["NOT_ON_SALE_YET", "MEMBER_ONLY"], await ReadErrorCodesAsync(response));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(100)]
    public async Task Validate_QuantityOutOfRange_ReturnsBadRequest(int quantity)
    {
        var client = await factory.CreateClient().LoginAsync(VipEmail, VipPassword);

        var response = await client.PostAsJsonAsync(ValidatePath, new { productCode = "P001", quantity });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var body = await ReadJsonAsync(response);
        Assert.Equal("輸入資料格式不正確", body.RootElement.GetProperty("title").GetString());
    }

    [Fact]
    public async Task Validate_CalledRepeatedly_DoesNotChangeStock()
    {
        var client = await factory.CreateClient().LoginAsync(VipEmail, VipPassword);

        for (var i = 0; i < 5; i++)
        {
            var response = await client.PostAsJsonAsync(ValidatePath, new { productCode = "P002", quantity = 3 });
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        }

        using var product = await ReadJsonAsync(await client.GetAsync("/api/products/P002"));
        Assert.Equal(200, product.RootElement.GetProperty("stock").GetInt32());
        Assert.Equal(0, product.RootElement.GetProperty("purchasedQuantity").GetInt32());
    }

    private static async Task<List<string>> ReadErrorCodesAsync(HttpResponseMessage response)
    {
        using var body = await ReadJsonAsync(response);
        return body.RootElement.GetProperty("errors").EnumerateArray()
            .Select(error => error.GetProperty("code").GetString()!)
            .ToList();
    }

    private static async Task<JsonDocument> ReadJsonAsync(HttpResponseMessage response) =>
        JsonDocument.Parse(await response.Content.ReadAsStringAsync());
}
