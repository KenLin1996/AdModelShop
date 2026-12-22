namespace AdModelShop.Api.Domain;

public sealed class Product
{
    public required string Code { get; init; }
    public required string Name { get; init; }
    public required ProductCategory Category { get; init; }
    public required string Scale { get; init; }
    public required decimal Price { get; init; }
    public required int PurchaseLimit { get; init; }
    public required bool VipOnly { get; init; }
    public required string ImageUrl { get; init; }

    /// <summary>null 表示已開放購買。</summary>
    public DateTimeOffset? SaleStartsAt { get; init; }

    // 庫存是唯一會變動的欄位，只能在扣庫存服務的商品鎖內修改，其他地方只讀。
    public required int Stock { get; set; }

    // 狀態由開賣時間與庫存即時算出，不另外存欄位，避免「庫存 0 但狀態仍是販售中」這類不一致。
    public ProductStatus GetStatus(DateTimeOffset now)
    {
        if (SaleStartsAt is { } startsAt && now < startsAt)
        {
            return ProductStatus.NotOnSaleYet;
        }

        return Stock > 0 ? ProductStatus.OnSale : ProductStatus.SoldOut;
    }
}
