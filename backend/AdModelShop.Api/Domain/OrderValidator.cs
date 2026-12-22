namespace AdModelShop.Api.Domain;

public sealed record OrderValidationError(OrderErrorCode Code, string Message);

/// <summary>
/// 訂單的業務規則檢核。純函式：所有需要的資料（含現在時間、已購數量）都由呼叫端傳入，
/// 檢核 API 與建立訂單（在商品鎖內）共用同一套規則。
/// </summary>
public static class OrderValidator
{
    // 商店在台灣，錯誤訊息裡的開賣時間以台灣時間顯示
    private static readonly TimeSpan TaiwanOffset = TimeSpan.FromHours(8);

    public static IReadOnlyList<OrderValidationError> Validate(
        Product? product, User user, int quantity, int purchasedQuantity, DateTimeOffset now)
    {
        if (product is null)
        {
            // 商品不存在時其他規則都無從檢查
            return [new(OrderErrorCode.ProductNotFound, "找不到此商品")];
        }

        // 列出所有違反的規則，使用者一次就能看到全部問題，不用改一個、送一次
        var errors = new List<OrderValidationError>();
        var status = product.GetStatus(now);

        if (status == ProductStatus.NotOnSaleYet)
        {
            var startsAt = product.SaleStartsAt!.Value.ToOffset(TaiwanOffset);
            errors.Add(new(OrderErrorCode.NotOnSaleYet, $"商品尚未開放購買，開賣時間：{startsAt:yyyy-MM-dd HH:mm}"));
        }
        else if (status == ProductStatus.SoldOut)
        {
            errors.Add(new(OrderErrorCode.SoldOut, "商品已售完"));
        }

        if (product.VipOnly && user.Tier != MemberTier.Vip)
        {
            errors.Add(new(OrderErrorCode.MemberOnly, "此商品限 VIP 會員購買"));
        }

        // 格式驗證已在 API 層擋下，這裡再檢查一次，因為建立訂單也會直接呼叫這裡
        if (quantity < 1)
        {
            errors.Add(new(OrderErrorCode.InvalidQuantity, "購買數量至少為 1"));
            return errors;
        }

        if (purchasedQuantity + quantity > product.PurchaseLimit)
        {
            var remaining = Math.Max(0, product.PurchaseLimit - purchasedQuantity);
            errors.Add(new(OrderErrorCode.PurchaseLimitExceeded,
                $"每人限購 {product.PurchaseLimit} 個，您還可以購買 {remaining} 個"));
        }

        // 庫存為 0 時已經回報售完，不重複回報庫存不足
        if (product.Stock > 0 && quantity > product.Stock)
        {
            errors.Add(new(OrderErrorCode.InsufficientStock, $"庫存不足，目前剩餘 {product.Stock} 個"));
        }

        return errors;
    }
}
