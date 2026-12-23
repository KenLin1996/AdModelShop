using AdModelShop.Api.Domain;

namespace AdModelShop.Api.Repositories;

public interface IOrderRepository
{
    Task AddAsync(Order order, CancellationToken cancellationToken = default);
    Task<Order?> FindByIdAsync(string id, CancellationToken cancellationToken = default);

    /// <summary>指定使用者的所有訂單，新的在前。</summary>
    Task<IReadOnlyList<Order>> FindByUserAsync(Guid userId, CancellationToken cancellationToken = default);

}
