using AdModelShop.Api.Domain;

namespace AdModelShop.Api.Repositories;

public sealed class InMemoryUserRepository : IUserRepository
{
    // 啟動後不再新增或刪除，只有讀取，所以一般 Dictionary 就是執行緒安全的
    private readonly Dictionary<string, User> _usersByEmail;
    private readonly Dictionary<Guid, User> _usersById;

    public InMemoryUserRepository(IEnumerable<User> users)
    {
        var list = users.ToList();
        _usersByEmail = list.ToDictionary(u => u.Email, StringComparer.OrdinalIgnoreCase);
        _usersById = list.ToDictionary(u => u.Id);
    }

    public Task<User?> FindByEmailAsync(string email, CancellationToken cancellationToken = default) =>
        Task.FromResult(_usersByEmail.GetValueOrDefault(email));

    public Task<User?> FindByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        Task.FromResult(_usersById.GetValueOrDefault(id));
}
