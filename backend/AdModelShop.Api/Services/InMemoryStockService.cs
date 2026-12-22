using System.Collections.Concurrent;

namespace AdModelShop.Api.Services;

public sealed class InMemoryStockService : IStockService
{
    private readonly ConcurrentDictionary<PurchaseKey, int> _purchased = new();

    public Task<int> GetPurchasedQuantityAsync(Guid userId, string productCode, CancellationToken cancellationToken = default) =>
        Task.FromResult(_purchased.GetValueOrDefault(new PurchaseKey(userId, Normalize(productCode))));

    private static string Normalize(string productCode) => productCode.Trim().ToUpperInvariant();

    private readonly record struct PurchaseKey(Guid UserId, string ProductCode);
}
