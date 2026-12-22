using System.Collections.Concurrent;
using AdModelShop.Api.Domain;

namespace AdModelShop.Api.Repositories;

public sealed class InMemoryOrderRepository : IOrderRepository
{
    // 訂單會在多個請求中同時新增，需要執行緒安全的集合
    private readonly ConcurrentDictionary<string, Order> _orders = new();

    public Task AddAsync(Order order, CancellationToken cancellationToken = default)
    {
        if (!_orders.TryAdd(order.Id, order))
        {
            throw new InvalidOperationException($"訂單編號重複：{order.Id}");
        }

        return Task.CompletedTask;
    }

    public Task<Order?> FindByIdAsync(string id, CancellationToken cancellationToken = default) =>
        Task.FromResult(_orders.GetValueOrDefault(id));
}
