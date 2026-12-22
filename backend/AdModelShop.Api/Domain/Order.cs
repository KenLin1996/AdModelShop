namespace AdModelShop.Api.Domain;

public sealed record Order
{
    /// <summary>訂單編號，格式為 yyyyMMdd＋流水號。</summary>
    public required string Id { get; init; }
    public required Guid UserId { get; init; }
    public required string ProductCode { get; init; }

    // 下單當下的名稱與單價另存一份，之後商品資料變動也不影響已成立的訂單。
    public required string ProductName { get; init; }
    public required decimal UnitPrice { get; init; }

    public required int Quantity { get; init; }
    public required decimal Subtotal { get; init; }
    public required decimal ShippingFee { get; init; }
    public required decimal Total { get; init; }
    public required OrderStatus Status { get; init; }
    public required DateTimeOffset CreatedAt { get; init; }
}
