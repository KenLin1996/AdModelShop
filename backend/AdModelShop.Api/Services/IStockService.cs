using AdModelShop.Api.Domain;

namespace AdModelShop.Api.Services;

/// <summary>
/// 庫存與每人已購數量。兩者必須在同一把商品鎖內一起更新，所以由同一個服務管理；
/// 抽成介面，之後多台伺服器時可換成 Redis 實作。
/// </summary>
public interface IStockService
{
    /// <summary>讀取當下的已購數量快照，只用於顯示與預先檢核；建立訂單時會在鎖內重新檢查。</summary>
    Task<int> GetPurchasedQuantityAsync(Guid userId, string productCode, CancellationToken cancellationToken = default);

    /// <summary>
    /// 在商品鎖內重新檢核，通過才扣庫存並累加已購數量。檢核與扣除之間不會有其他請求插隊。
    /// </summary>
    Task<StockReservation> ReserveAsync(
        Product product, User user, int quantity, DateTimeOffset now, CancellationToken cancellationToken = default);

    /// <summary>取消訂單時在商品鎖內加回庫存並扣回已購數量，跟扣除時用同一把鎖，才不會和下單互相插隊。</summary>
    Task ReleaseAsync(Product product, Guid userId, int quantity, CancellationToken cancellationToken = default);
}

public sealed record StockReservation(IReadOnlyList<OrderValidationError> Errors)
{
    public bool Succeeded => Errors.Count == 0;
}
