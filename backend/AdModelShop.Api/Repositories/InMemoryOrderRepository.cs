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

    // 換成資料庫時對應：WHERE user_id = @userId ORDER BY created_at DESC，並在 (user_id, created_at) 建索引
    public Task<IReadOnlyList<Order>> FindByUserAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        IReadOnlyList<Order> result = _orders.Values
            .Where(order => order.UserId == userId)
            .OrderByDescending(order => order.CreatedAt)
            // 同一時間成立的訂單，用編號（流水號遞增）決定先後
            .ThenByDescending(order => order.Id, StringComparer.Ordinal)
            .ToList();
        return Task.FromResult(result);
    }
}
