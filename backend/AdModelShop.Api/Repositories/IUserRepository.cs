using AdModelShop.Api.Domain;

namespace AdModelShop.Api.Repositories;

// 介面先用非同步簽章：之後換成資料庫實作時，呼叫端不用改
public interface IUserRepository
{
    Task<User?> FindByEmailAsync(string email, CancellationToken cancellationToken = default);
    Task<User?> FindByIdAsync(Guid id, CancellationToken cancellationToken = default);
}
