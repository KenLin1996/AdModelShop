namespace AdModelShop.Api.Domain;

public sealed record OrderPrice(decimal Subtotal, decimal ShippingFee, decimal Total);

/// <summary>
/// 金額一律由後端計算，不採用前端傳來的任何金額。
/// 使用 decimal：double 是二進位浮點數，0.1 這類十進位小數無法精確表示，累加後會出現誤差。
/// </summary>
public static class OrderPricing
{
    public static OrderPrice Calculate(decimal unitPrice, int quantity, decimal shippingFee, decimal freeShippingThreshold)
    {
        var subtotal = unitPrice * quantity;
        var fee = subtotal >= freeShippingThreshold ? 0m : shippingFee;
        return new OrderPrice(subtotal, fee, subtotal + fee);
    }
}
