using System.ComponentModel.DataAnnotations;
using AdModelShop.Api.Domain;

namespace AdModelShop.Api.Dtos;

/// <summary>檢核與建立訂單共用的請求。這裡只驗格式，業務規則由 OrderValidator 檢查。</summary>
public sealed record OrderRequest
{
    [Required(ErrorMessage = "請選擇商品")]
    [MaxLength(20)]
    public string ProductCode { get; init; } = "";

    // 欄位沒送時 int 預設為 0，也會被這裡擋下
    [Range(1, 99, ErrorMessage = "購買數量須為 1～99")]
    public int Quantity { get; init; }
}

public sealed record OrderSummaryResponse(
    string ProductCode,
    string ProductName,
    decimal UnitPrice,
    int Quantity,
    decimal Subtotal,
    decimal ShippingFee,
    decimal Total,
    int RemainingStock,
    int RemainingLimit);

public sealed record OrderErrorResponse(OrderErrorCode Code, string Message);

public sealed record OrderResponse(
    string Id,
    string ProductCode,
    string ProductName,
    decimal UnitPrice,
    int Quantity,
    decimal Subtotal,
    decimal ShippingFee,
    decimal Total,
    OrderStatus Status,
    DateTimeOffset CreatedAt)
{
    public static OrderResponse From(Order order) => new(
        order.Id, order.ProductCode, order.ProductName, order.UnitPrice, order.Quantity,
        order.Subtotal, order.ShippingFee, order.Total, order.Status, order.CreatedAt);
}
