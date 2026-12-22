namespace AdModelShop.Api.Domain;

/// <summary>
/// 訂單檢核的錯誤代碼。API 回應時序列化為大寫底線格式，例如 <c>SOLD_OUT</c>。
/// </summary>
public enum OrderErrorCode
{
    ProductNotFound,
    NotOnSaleYet,
    SoldOut,
    MemberOnly,
    InvalidQuantity,
    PurchaseLimitExceeded,
    InsufficientStock,
    IdempotencyKeyReused,
}
