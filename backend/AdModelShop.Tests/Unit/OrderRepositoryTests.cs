using AdModelShop.Api.Domain;
using AdModelShop.Api.Repositories;

namespace AdModelShop.Tests.Unit;

public class OrderRepositoryTests
{
    private readonly InMemoryOrderRepository _repository = new();

    [Fact]
    public async Task TryChangeStatusAsync_ExpectedStatus_ChangesAndReturnsTrue()
    {
        await _repository.AddAsync(CreateOrder("20261223000001"));

        var changed = await _repository.TryChangeStatusAsync("20261223000001", OrderStatus.PendingPayment, OrderStatus.Cancelled);

        Assert.True(changed);
        Assert.Equal(OrderStatus.Cancelled, (await _repository.FindByIdAsync("20261223000001"))!.Status);
    }

    [Fact]
    public async Task TryChangeStatusAsync_StatusAlreadyChanged_ReturnsFalse()
    {
        await _repository.AddAsync(CreateOrder("20261223000001"));
        await _repository.TryChangeStatusAsync("20261223000001", OrderStatus.PendingPayment, OrderStatus.Cancelled);

        Assert.False(await _repository.TryChangeStatusAsync("20261223000001", OrderStatus.PendingPayment, OrderStatus.Cancelled));
    }

    [Fact]
    public async Task TryChangeStatusAsync_UnknownOrder_ReturnsFalse()
    {
        Assert.False(await _repository.TryChangeStatusAsync("20261223999999", OrderStatus.PendingPayment, OrderStatus.Cancelled));
    }

    [Fact]
    public async Task TryChangeStatusAsync_ManyParallelCalls_OnlyOneSucceeds()
    {
        await _repository.AddAsync(CreateOrder("20261223000001"));

        var results = await Task.WhenAll(Enumerable.Range(0, 100).Select(_ => Task.Run(() =>
            _repository.TryChangeStatusAsync("20261223000001", OrderStatus.PendingPayment, OrderStatus.Cancelled))));

        Assert.Single(results, result => result);
    }

    private static Order CreateOrder(string id) => new()
    {
        Id = id,
        UserId = Guid.NewGuid(),
        ProductCode = "P001",
        ProductName = "測試商品",
        UnitPrice = 1200m,
        Quantity = 1,
        Subtotal = 1200m,
        ShippingFee = 100m,
        Total = 1300m,
        Status = OrderStatus.PendingPayment,
        CreatedAt = new DateTimeOffset(2026, 12, 23, 10, 0, 0, TimeSpan.FromHours(8)),
    };
}
