namespace AdModelShop.Api.Services;

/// <summary>
/// 庫存與每人已購數量。兩者必須在同一把商品鎖內一起更新，所以由同一個服務管理；
/// 抽成介面，之後多台伺服器時可換成 Redis 實作。
/// </summary>
public interface IStockService
{
    /// <summary>讀取當下的已購數量快照，只用於顯示與預先檢核；建立訂單時會在鎖內重新檢查。</summary>
    Task<int> GetPurchasedQuantityAsync(Guid userId, string productCode, CancellationToken cancellationToken = default);
}
