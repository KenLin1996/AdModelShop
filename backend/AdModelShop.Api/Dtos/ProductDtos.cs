using System.Diagnostics.CodeAnalysis;
using AdModelShop.Api.Domain;

namespace AdModelShop.Api.Dtos;

public record ProductResponse
{
    public required string Code { get; init; }
    public required string Name { get; init; }
    public required ProductCategory Category { get; init; }
    public required string Scale { get; init; }
    public required decimal Price { get; init; }
    public required int Stock { get; init; }
    public required int PurchaseLimit { get; init; }
    public required bool VipOnly { get; init; }
    public required ProductStatus Status { get; init; }
    public required DateTimeOffset? SaleStartsAt { get; init; }
    public required string ImageUrl { get; init; }
}

/// <summary>單一商品：多了依目前登入者計算的已購數量與剩餘可買數量。</summary>
public sealed record ProductDetailResponse : ProductResponse
{
    // 透過 record 的複製建構子帶入基本欄位，之後 ProductResponse 新增欄位時這裡不用跟著改
    [SetsRequiredMembers]
    public ProductDetailResponse(ProductResponse product, int purchasedQuantity, int remainingLimit) : base(product)
    {
        PurchasedQuantity = purchasedQuantity;
        RemainingLimit = remainingLimit;
    }

    public int PurchasedQuantity { get; }

    /// <summary>限購數量 − 已購數量；前端另外與庫存取較小值作為輸入上限。</summary>
    public int RemainingLimit { get; }
}
