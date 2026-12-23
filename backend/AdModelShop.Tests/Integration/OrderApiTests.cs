using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using static AdModelShop.Tests.Integration.HttpClientLoginExtensions;

namespace AdModelShop.Tests.Integration;

public class OrderApiTests(TestWebApplicationFactory factory) : IClassFixture<TestWebApplicationFactory>
{
    private const string OrdersPath = "/api/orders";

    [Fact]
    public async Task Create_WithoutToken_ReturnsUnauthorized()
    {
        var response = await PostOrderAsync(factory.CreateClient(), "P001", 1, Guid.NewGuid().ToString());

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Create_ValidOrder_ReturnsCreatedAndUpdatesProduct()
    {
        // 會改變庫存，用獨立的測試主機
        await using var isolatedFactory = new TestWebApplicationFactory();
        var client = await isolatedFactory.CreateClient().LoginAsync(MemberEmail, MemberPassword);

        var response = await PostOrderAsync(client, "P002", 1, Guid.NewGuid().ToString());

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        using var order = await ReadJsonAsync(response);
        var orderId = order.RootElement.GetProperty("id").GetString()!;
        Assert.Matches(@"^20261222\d{6}$", orderId);
        Assert.Equal("PENDING_PAYMENT", order.RootElement.GetProperty("status").GetString());
        Assert.Equal(1080m, order.RootElement.GetProperty("total").GetDecimal());
        Assert.EndsWith($"/api/orders/{orderId}", response.Headers.Location?.ToString());

        using var product = await ReadJsonAsync(await client.GetAsync("/api/products/P002"));
        Assert.Equal(199, product.RootElement.GetProperty("stock").GetInt32());
        Assert.Equal(1, product.RootElement.GetProperty("purchasedQuantity").GetInt32());
        Assert.Equal(2, product.RootElement.GetProperty("remainingLimit").GetInt32());
    }

    [Theory]
    [InlineData(null)]
    [InlineData("not-a-uuid")]
    public async Task Create_MissingOrInvalidIdempotencyKey_ReturnsBadRequest(string? idempotencyKey)
    {
        var client = await factory.CreateClient().LoginAsync(MemberEmail, MemberPassword);

        var response = await PostOrderAsync(client, "P001", 1, idempotencyKey);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Create_SameKeyDifferentRequest_ReturnsIdempotencyKeyReused()
    {
        var client = await factory.CreateClient().LoginAsync(VipEmail, VipPassword);
        var key = Guid.NewGuid().ToString();
        await PostOrderAsync(client, "P001", 1, key);

        var response = await PostOrderAsync(client, "P001", 2, key);

        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
        Assert.Equal("IDEMPOTENCY_KEY_REUSED", await ReadFirstErrorCodeAsync(response));
    }

    [Fact]
    public async Task Create_RuleViolated_ReturnsUnprocessableEntity()
    {
        var client = await factory.CreateClient().LoginAsync(MemberEmail, MemberPassword);

        var response = await PostOrderAsync(client, "P003", 1, Guid.NewGuid().ToString());

        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
        Assert.Equal("MEMBER_ONLY", await ReadFirstErrorCodeAsync(response));
    }

    [Fact]
    public async Task GetById_OwnOrder_ReturnsOrder()
    {
        var client = await factory.CreateClient().LoginAsync(MemberEmail, MemberPassword);
        var orderId = await CreateOrderAsync(client);

        var response = await client.GetAsync($"{OrdersPath}/{orderId}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var body = await ReadJsonAsync(response);
        Assert.Equal(orderId, body.RootElement.GetProperty("id").GetString());
    }

    [Fact]
    public async Task GetById_OtherUsersOrder_ReturnsNotFound()
    {
        var owner = await factory.CreateClient().LoginAsync(MemberEmail, MemberPassword);
        var orderId = await CreateOrderAsync(owner);
        var otherUser = await factory.CreateClient().LoginAsync(VipEmail, VipPassword);

        var response = await otherUser.GetAsync($"{OrdersPath}/{orderId}");

        // 與不存在的訂單相同，不透露這個編號是否存在
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetById_UnknownOrder_ReturnsNotFound()
    {
        var client = await factory.CreateClient().LoginAsync(MemberEmail, MemberPassword);

        var response = await client.GetAsync($"{OrdersPath}/20261222999999");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task List_WithoutToken_ReturnsUnauthorized()
    {
        var response = await factory.CreateClient().GetAsync(OrdersPath);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task List_NoOrders_ReturnsEmptyArray()
    {
        // 共用主機上其他測試會建立訂單，用獨立的測試主機確保這個使用者沒有訂單
        await using var isolatedFactory = new TestWebApplicationFactory();
        var client = await isolatedFactory.CreateClient().LoginAsync(MemberEmail, MemberPassword);

        using var body = await ReadJsonAsync(await client.GetAsync(OrdersPath));

        Assert.Equal(JsonValueKind.Array, body.RootElement.ValueKind);
        Assert.Equal(0, body.RootElement.GetArrayLength());
    }

    [Fact]
    public async Task List_ReturnsOnlyOwnOrdersNewestFirst()
    {
        await using var isolatedFactory = new TestWebApplicationFactory();
        var member = await isolatedFactory.CreateClient().LoginAsync(MemberEmail, MemberPassword);
        var vip = await isolatedFactory.CreateClient().LoginAsync(VipEmail, VipPassword);
        var first = await CreateOrderAsync(member);
        var othersOrder = await CreateOrderAsync(vip);
        var second = await CreateOrderAsync(member);

        var response = await member.GetAsync(OrdersPath);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var body = await ReadJsonAsync(response);
        var ids = body.RootElement.EnumerateArray().Select(order => order.GetProperty("id").GetString()).ToList();
        // 測試主機的時間固定，三筆成立時間相同，靠編號決定先後
        Assert.Equal([second, first], ids);
        Assert.DoesNotContain(othersOrder, ids);
    }

    [Fact]
    public async Task Cancel_WithoutToken_ReturnsUnauthorized()
    {
        var response = await factory.CreateClient().PostAsync($"{OrdersPath}/20261222000001/cancel", null);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Cancel_OwnPendingOrder_ReturnsCancelledAndRestoresStockAndLimit()
    {
        // 會改變庫存，用獨立的測試主機
        await using var isolatedFactory = new TestWebApplicationFactory();
        var client = await isolatedFactory.CreateClient().LoginAsync(MemberEmail, MemberPassword);
        var orderId = await CreateOrderAsync(client);

        var response = await client.PostAsync($"{OrdersPath}/{orderId}/cancel", null);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var order = await ReadJsonAsync(response);
        Assert.Equal("CANCELLED", order.RootElement.GetProperty("status").GetString());

        using var product = await ReadJsonAsync(await client.GetAsync("/api/products/P001"));
        Assert.Equal(300, product.RootElement.GetProperty("stock").GetInt32());
        Assert.Equal(0, product.RootElement.GetProperty("purchasedQuantity").GetInt32());
        Assert.Equal(3, product.RootElement.GetProperty("remainingLimit").GetInt32());
    }

    [Fact]
    public async Task Cancel_AlreadyCancelled_ReturnsCancelledAndRestoresStockOnce()
    {
        await using var isolatedFactory = new TestWebApplicationFactory();
        var client = await isolatedFactory.CreateClient().LoginAsync(MemberEmail, MemberPassword);
        var orderId = await CreateOrderAsync(client);
        await client.PostAsync($"{OrdersPath}/{orderId}/cancel", null);

        // 連點或斷線重送：不回錯誤，也不會再加一次庫存
        var response = await client.PostAsync($"{OrdersPath}/{orderId}/cancel", null);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var order = await ReadJsonAsync(response);
        Assert.Equal("CANCELLED", order.RootElement.GetProperty("status").GetString());
        using var product = await ReadJsonAsync(await client.GetAsync("/api/products/P001"));
        Assert.Equal(300, product.RootElement.GetProperty("stock").GetInt32());
    }

    [Fact]
    public async Task Cancel_OtherUsersOrder_ReturnsNotFoundAndKeepsOrder()
    {
        var owner = await factory.CreateClient().LoginAsync(MemberEmail, MemberPassword);
        var orderId = await CreateOrderAsync(owner);
        var otherUser = await factory.CreateClient().LoginAsync(VipEmail, VipPassword);

        var response = await otherUser.PostAsync($"{OrdersPath}/{orderId}/cancel", null);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        using var order = await ReadJsonAsync(await owner.GetAsync($"{OrdersPath}/{orderId}"));
        Assert.Equal("PENDING_PAYMENT", order.RootElement.GetProperty("status").GetString());
    }

    [Fact]
    public async Task Cancel_UnknownOrder_ReturnsNotFound()
    {
        var client = await factory.CreateClient().LoginAsync(MemberEmail, MemberPassword);

        var response = await client.PostAsync($"{OrdersPath}/20261222999999/cancel", null);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Create_ExceedsRateLimit_ReturnsTooManyRequestsWithRetryAfter()
    {
        // 桶子只有 2 個、60 秒才補 1 個，測試期間不會被補回
        var limitedFactory = factory.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("RateLimit:CreateOrder:TokenLimit", "2");
            builder.UseSetting("RateLimit:CreateOrder:TokensPerPeriod", "1");
            builder.UseSetting("RateLimit:CreateOrder:ReplenishmentSeconds", "60");
        });
        var client = await limitedFactory.CreateClient().LoginAsync(VipEmail, VipPassword);
        var otherUser = await limitedFactory.CreateClient().LoginAsync(MemberEmail, MemberPassword);

        for (var i = 0; i < 2; i++)
        {
            var allowed = await PostOrderAsync(client, "P002", 1, Guid.NewGuid().ToString());
            Assert.NotEqual(HttpStatusCode.TooManyRequests, allowed.StatusCode);
        }
        var limited = await PostOrderAsync(client, "P002", 1, Guid.NewGuid().ToString());
        var otherUserResponse = await PostOrderAsync(otherUser, "P002", 1, Guid.NewGuid().ToString());

        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
        Assert.True(limited.Headers.RetryAfter?.Delta > TimeSpan.Zero);
        using var body = await ReadJsonAsync(limited);
        Assert.StartsWith("目前購買人數眾多", body.RootElement.GetProperty("title").GetString());
        // 依使用者計算：別人不受影響
        Assert.NotEqual(HttpStatusCode.TooManyRequests, otherUserResponse.StatusCode);
    }

    private static async Task<HttpResponseMessage> PostOrderAsync(HttpClient client, string productCode, int quantity, string? idempotencyKey)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, OrdersPath)
        {
            Content = JsonContent.Create(new { productCode, quantity }),
        };
        if (idempotencyKey is not null)
        {
            request.Headers.Add("Idempotency-Key", idempotencyKey);
        }

        return await client.SendAsync(request);
    }

    private static async Task<string> CreateOrderAsync(HttpClient client)
    {
        var response = await PostOrderAsync(client, "P001", 1, Guid.NewGuid().ToString());
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        using var body = await ReadJsonAsync(response);
        return body.RootElement.GetProperty("id").GetString()!;
    }

    private static async Task<string> ReadFirstErrorCodeAsync(HttpResponseMessage response)
    {
        using var body = await ReadJsonAsync(response);
        return body.RootElement.GetProperty("errors")[0].GetProperty("code").GetString()!;
    }

    private static async Task<JsonDocument> ReadJsonAsync(HttpResponseMessage response) =>
        JsonDocument.Parse(await response.Content.ReadAsStringAsync());
}
