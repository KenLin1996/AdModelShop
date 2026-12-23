using AdModelShop.Api.Domain;
using AdModelShop.Api.Services;

namespace AdModelShop.Tests.Unit;

public class StockServiceTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 22, 10, 0, 0, TimeSpan.FromHours(8));

    private readonly InMemoryStockService _service = new();

    [Fact]
    public async Task ReserveAsync_Valid_DeductsStockAndRecordsPurchase()
    {
        var product = CreateProduct(stock: 10, purchaseLimit: 3);
        var user = CreateUser();

        var reservation = await _service.ReserveAsync(product, user, quantity: 2, Now);

        Assert.True(reservation.Succeeded);
        Assert.Equal(8, product.Stock);
        Assert.Equal(2, await _service.GetPurchasedQuantityAsync(user.Id, product.Code));
    }

    [Fact]
    public async Task ReserveAsync_ExceedsLimit_ChangesNothing()
    {
        var product = CreateProduct(stock: 10, purchaseLimit: 3);
        var user = CreateUser();
        await _service.ReserveAsync(product, user, quantity: 2, Now);

        var reservation = await _service.ReserveAsync(product, user, quantity: 2, Now);

        Assert.False(reservation.Succeeded);
        Assert.Equal(OrderErrorCode.PurchaseLimitExceeded, Assert.Single(reservation.Errors).Code);
        Assert.Equal(8, product.Stock);
        Assert.Equal(2, await _service.GetPurchasedQuantityAsync(user.Id, product.Code));
    }

    [Fact]
    public async Task ReserveAsync_ExceedsStock_ChangesNothing()
    {
        var product = CreateProduct(stock: 1, purchaseLimit: 3);
        var user = CreateUser();

        var reservation = await _service.ReserveAsync(product, user, quantity: 2, Now);

        Assert.Equal(OrderErrorCode.InsufficientStock, Assert.Single(reservation.Errors).Code);
        Assert.Equal(1, product.Stock);
        Assert.Equal(0, await _service.GetPurchasedQuantityAsync(user.Id, product.Code));
    }

    [Fact]
    public async Task ReserveAsync_DifferentCaseProductCode_SharesPurchaseRecord()
    {
        var product = CreateProduct(stock: 10, purchaseLimit: 3);
        var user = CreateUser();
        await _service.ReserveAsync(product, user, quantity: 2, Now);

        Assert.Equal(2, await _service.GetPurchasedQuantityAsync(user.Id, "t001"));
    }

    [Fact]
    public async Task ReserveAsync_ManyParallelRequests_NeverOversells()
    {
        // 直接對服務做平行測試：1,000 個不同使用者同時各買 1 個，庫存只有 300
        var product = CreateProduct(stock: 300, purchaseLimit: 1);
        var users = Enumerable.Range(0, 1000).Select(_ => CreateUser()).ToList();

        var reservations = await Task.WhenAll(users.Select(user =>
            Task.Run(() => _service.ReserveAsync(product, user, quantity: 1, Now))));

        Assert.Equal(300, reservations.Count(reservation => reservation.Succeeded));
        Assert.Equal(0, product.Stock);
    }

    [Fact]
    public async Task ReleaseAsync_AfterReserve_RestoresStockAndPurchaseLimit()
    {
        var product = CreateProduct(stock: 10, purchaseLimit: 3);
        var user = CreateUser();
        await _service.ReserveAsync(product, user, quantity: 2, Now);

        await _service.ReleaseAsync(product, user.Id, quantity: 2);

        Assert.Equal(10, product.Stock);
        Assert.Equal(0, await _service.GetPurchasedQuantityAsync(user.Id, product.Code));
        Assert.True((await _service.ReserveAsync(product, user, quantity: 3, Now)).Succeeded);
    }

    [Fact]
    public async Task ReleaseAsync_InterleavedWithReserves_KeepsStockConsistent()
    {
        // 庫存 100 先被賣光；接著 100 人取消、另外 100 人同時下單。
        // 加回與扣除若沒有用同一把鎖，「+=」和「-=」會互相蓋掉，最後的庫存就對不上
        var product = CreateProduct(stock: 100, purchaseLimit: 1);
        var buyers = Enumerable.Range(0, 100).Select(_ => CreateUser()).ToList();
        foreach (var buyer in buyers)
        {
            await _service.ReserveAsync(product, buyer, quantity: 1, Now);
        }
        var newBuyers = Enumerable.Range(0, 100).Select(_ => CreateUser()).ToList();

        var releases = buyers.Select(buyer => Task.Run(() => _service.ReleaseAsync(product, buyer.Id, quantity: 1)));
        var reserves = newBuyers.Select(buyer => Task.Run(() => _service.ReserveAsync(product, buyer, quantity: 1, Now))).ToList();
        await Task.WhenAll(releases.Concat<Task>(reserves));

        var succeeded = reserves.Count(task => task.Result.Succeeded);
        Assert.Equal(100 - succeeded, product.Stock);
        Assert.InRange(product.Stock, 0, 100);
    }

    private static User CreateUser() => new()
    {
        Id = Guid.NewGuid(), Email = "user@example.com", Name = "測試會員", PasswordHash = "hash", Tier = MemberTier.Regular,
    };

    private static Product CreateProduct(int stock, int purchaseLimit) => new()
    {
        Code = "T001", Name = "測試商品", Category = ProductCategory.Tank, Scale = "1/35",
        Price = 1000m, Stock = stock, PurchaseLimit = purchaseLimit, VipOnly = false, ImageUrl = "/images/t001.webp",
    };
}
