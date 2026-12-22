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
