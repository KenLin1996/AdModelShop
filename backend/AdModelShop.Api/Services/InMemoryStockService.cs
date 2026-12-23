using System.Collections.Concurrent;
using AdModelShop.Api.Domain;

namespace AdModelShop.Api.Services;

/// <summary>
/// 單機版的庫存服務。只在一個程式內有效：部署多台伺服器時，每台各有一份鎖和資料，
/// 需要改成資料庫條件式 UPDATE 或 Redis 實作。
/// </summary>
public sealed class InMemoryStockService : IStockService
{
    // 每個商品一把鎖：搶 P003 的請求不會卡住買 P001 的請求
    private readonly ConcurrentDictionary<string, Lock> _productLocks = new();

    // 只在對應商品的鎖內寫入；鎖外的讀取（顯示用）由 ConcurrentDictionary 保證不會讀到壞掉的資料
    private readonly ConcurrentDictionary<PurchaseKey, int> _purchased = new();

    public Task<int> GetPurchasedQuantityAsync(Guid userId, string productCode, CancellationToken cancellationToken = default) =>
        Task.FromResult(_purchased.GetValueOrDefault(new PurchaseKey(userId, Normalize(productCode))));

    public Task<StockReservation> ReserveAsync(
        Product product, User user, int quantity, DateTimeOffset now, CancellationToken cancellationToken = default)
    {
        var code = Normalize(product.Code);
        var purchaseKey = new PurchaseKey(user.Id, code);

        // GetOrAdd 同時被呼叫時可能建立多個 Lock，但只有一個會存進字典，所有請求拿到的都是同一個
        var productLock = _productLocks.GetOrAdd(code, _ => new Lock());

        // 「讀已購數量 → 檢核 → 扣庫存 → 累加已購」必須一起完成：
        // 只要中間被插隊，兩個請求就可能都看到「還有 1 個」或「還能買 1 個」，造成超賣或超過限購
        lock (productLock)
        {
            var purchased = _purchased.GetValueOrDefault(purchaseKey);
            var errors = OrderValidator.Validate(product, user, quantity, purchased, now);
            if (errors.Count == 0)
            {
                product.Stock -= quantity;
                _purchased[purchaseKey] = purchased + quantity;
            }

            return Task.FromResult(new StockReservation(errors));
        }
    }

    public Task ReleaseAsync(Product product, Guid userId, int quantity, CancellationToken cancellationToken = default)
    {
        var code = Normalize(product.Code);
        var purchaseKey = new PurchaseKey(userId, code);
        var productLock = _productLocks.GetOrAdd(code, _ => new Lock());

        // 「+=」其實是讀取、相加、寫回三步，和扣庫存同時發生時會蓋掉對方的結果，所以也要在鎖內
        lock (productLock)
        {
            product.Stock += quantity;
            _purchased[purchaseKey] = Math.Max(0, _purchased.GetValueOrDefault(purchaseKey) - quantity);
        }

        return Task.CompletedTask;
    }

    private static string Normalize(string productCode) => productCode.Trim().ToUpperInvariant();

    private readonly record struct PurchaseKey(Guid UserId, string ProductCode);
}
