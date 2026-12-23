using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using AdModelShop.Api.Repositories;
using Microsoft.Extensions.DependencyInjection;

namespace AdModelShop.Tests.Integration;

/// <summary>
/// 證明高併發下資料仍然正確：不超賣、不超過每人限購、同一筆訂單不重複建立。
/// 所有請求先準備好，再一起放行，確保它們真的同時進到 API。
/// </summary>
public class ConcurrencyTests
{
    [Fact]
    public async Task CreateOrder_200VipMembersBuyLimitedEdition_SellsExactlyStock()
    {
        await using var factory = new ConcurrencyTestFactory();
        var client = factory.CreateClient();

        // P003 庫存 100、每人限購 1、VIP 限定；200 位不同的 VIP 會員同時各買 1 個
        var responses = await SendSimultaneously(factory.TestVipUsers.Select(user =>
            CreateOrderRequest("P003", 1, Guid.NewGuid(), factory.CreateAuthorization(user))), client);

        var created = responses.Where(response => response.StatusCode == HttpStatusCode.Created).ToList();
        var rejected = responses.Where(response => response.StatusCode == HttpStatusCode.UnprocessableEntity).ToList();
        Assert.Equal(100, created.Count);
        Assert.Equal(100, rejected.Count);
        foreach (var response in rejected)
        {
            Assert.Contains(await ReadErrorCodeAsync(response), new[] { "INSUFFICIENT_STOCK", "SOLD_OUT" });
        }

        var orderIds = await Task.WhenAll(created.Select(ReadOrderIdAsync));
        Assert.Equal(100, orderIds.Distinct().Count());

        var product = await factory.Services.GetRequiredService<IProductRepository>().FindByCodeAsync("P003");
        Assert.Equal(0, product!.Stock);
    }

    [Fact]
    public async Task CreateOrder_SameUserTenParallelRequests_RespectsPurchaseLimit()
    {
        await using var factory = new ConcurrencyTestFactory();
        // P004 原本尚未開賣，把時間調到開賣之後；token 也用調整後的時間簽發
        factory.Time.SetUtcNow(new DateTimeOffset(2027, 1, 1, 10, 0, 0, TimeSpan.FromHours(8)));
        var client = factory.CreateClient();
        var authorization = factory.CreateAuthorization(factory.TestVipUsers[0]);

        // P004 每人限購 2；同一位使用者用 10 個不同的 Idempotency-Key 同時各買 1 個（模擬開了很多分頁）
        var responses = await SendSimultaneously(Enumerable.Range(0, 10).Select(_ =>
            CreateOrderRequest("P004", 1, Guid.NewGuid(), authorization)), client);

        Assert.Equal(2, responses.Count(response => response.StatusCode == HttpStatusCode.Created));
        var rejected = responses.Where(response => response.StatusCode == HttpStatusCode.UnprocessableEntity).ToList();
        Assert.Equal(8, rejected.Count);
        foreach (var response in rejected)
        {
            Assert.Equal("PURCHASE_LIMIT_EXCEEDED", await ReadErrorCodeAsync(response));
        }

        var product = await factory.Services.GetRequiredService<IProductRepository>().FindByCodeAsync("P004");
        Assert.Equal(198, product!.Stock);
    }

    [Fact]
    public async Task CreateOrder_SameIdempotencyKeySentTwentyTimes_CreatesOneOrder()
    {
        await using var factory = new ConcurrencyTestFactory();
        var client = factory.CreateClient();
        var authorization = factory.CreateAuthorization(factory.TestVipUsers[0]);
        var key = Guid.NewGuid();

        // 模擬使用者連點或網路逾時後自動重送：同一個 key 同時送 20 次
        var responses = await SendSimultaneously(Enumerable.Range(0, 20).Select(_ =>
            CreateOrderRequest("P001", 1, key, authorization)), client);

        Assert.All(responses, response => Assert.Equal(HttpStatusCode.Created, response.StatusCode));
        var bodies = await Task.WhenAll(responses.Select(response => response.Content.ReadAsStringAsync()));
        Assert.Single(bodies.Distinct());

        var product = await factory.Services.GetRequiredService<IProductRepository>().FindByCodeAsync("P001");
        Assert.Equal(299, product!.Stock);
    }

    [Fact]
    public async Task CancelOrder_SameOrderTwentyParallelRequests_RestoresStockOnce()
    {
        await using var factory = new ConcurrencyTestFactory();
        var client = factory.CreateClient();
        var authorization = factory.CreateAuthorization(factory.TestVipUsers[0]);
        var created = await client.SendAsync(CreateOrderRequest("P001", 2, Guid.NewGuid(), authorization));
        var orderId = await ReadOrderIdAsync(created);

        // 連點「取消訂單」或多個分頁同時取消：只有一個請求能把狀態改成已取消，庫存只加回一次
        var responses = await SendSimultaneously(Enumerable.Range(0, 20).Select(_ =>
        {
            var request = new HttpRequestMessage(HttpMethod.Post, $"/api/orders/{orderId}/cancel");
            request.Headers.Authorization = authorization;
            return request;
        }), client);

        Assert.All(responses, response => Assert.Equal(HttpStatusCode.OK, response.StatusCode));
        var product = await factory.Services.GetRequiredService<IProductRepository>().FindByCodeAsync("P001");
        Assert.Equal(300, product!.Stock);
    }

    private static async Task<HttpResponseMessage[]> SendSimultaneously(IEnumerable<HttpRequestMessage> requests, HttpClient client)
    {
        var startSignal = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var tasks = requests.Select(request => Task.Run(async () =>
        {
            await startSignal.Task;
            return await client.SendAsync(request);
        })).ToList();

        startSignal.SetResult();
        return await Task.WhenAll(tasks);
    }

    private static HttpRequestMessage CreateOrderRequest(
        string productCode, int quantity, Guid idempotencyKey, AuthenticationHeaderValue authorization)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/orders")
        {
            Content = JsonContent.Create(new { productCode, quantity }),
        };
        request.Headers.Authorization = authorization;
        request.Headers.Add("Idempotency-Key", idempotencyKey.ToString());
        return request;
    }

    private static async Task<string> ReadErrorCodeAsync(HttpResponseMessage response)
    {
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return body.RootElement.GetProperty("errors")[0].GetProperty("code").GetString()!;
    }

    private static async Task<string> ReadOrderIdAsync(HttpResponseMessage response)
    {
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return body.RootElement.GetProperty("id").GetString()!;
    }
}
