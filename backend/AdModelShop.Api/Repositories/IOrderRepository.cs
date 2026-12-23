using AdModelShop.Api.Domain;

namespace AdModelShop.Api.Repositories;

public interface IOrderRepository
{
    Task AddAsync(Order order, CancellationToken cancellationToken = default);
    Task<Order?> FindByIdAsync(string id, CancellationToken cancellationToken = default);

    /// <summary>指定使用者的所有訂單，新的在前。</summary>
    Task<IReadOnlyList<Order>> FindByUserAsync(Guid userId, CancellationToken cancellationToken = default);

    /// <summary>
    /// 只有目前狀態等於 <paramref name="expected"/> 時才改成 <paramref name="next"/>，回傳是否改成功。
    /// 同時有多個請求改同一筆訂單時，只會有一個成功，呼叫端靠這個結果決定要不要做後續動作（例如加回庫存）。
    /// </summary>
    Task<bool> TryChangeStatusAsync(string id, OrderStatus expected, OrderStatus next, CancellationToken cancellationToken = default);
}
