using AdModelShop.Api.Domain;

namespace AdModelShop.Api.Repositories;

public interface IOrderRepository
{
    Task AddAsync(Order order, CancellationToken cancellationToken = default);
    Task<Order?> FindByIdAsync(string id, CancellationToken cancellationToken = default);
}
