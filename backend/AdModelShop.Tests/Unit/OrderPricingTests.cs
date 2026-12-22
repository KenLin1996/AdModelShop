using AdModelShop.Api.Domain;

namespace AdModelShop.Tests.Unit;

public class OrderPricingTests
{
    private const decimal ShippingFee = 100m;
    private const decimal FreeShippingThreshold = 2000m;

    [Fact]
    public void Calculate_BelowThreshold_AddsShippingFee()
    {
        var price = OrderPricing.Calculate(1999m, 1, ShippingFee, FreeShippingThreshold);

        Assert.Equal(new OrderPrice(1999m, 100m, 2099m), price);
    }

    [Fact]
    public void Calculate_ExactlyAtThreshold_FreeShipping()
    {
        var price = OrderPricing.Calculate(1000m, 2, ShippingFee, FreeShippingThreshold);

        Assert.Equal(new OrderPrice(2000m, 0m, 2000m), price);
    }

    [Fact]
    public void Calculate_MultipleItems_SubtotalIsUnitPriceTimesQuantity()
    {
        var price = OrderPricing.Calculate(980m, 3, ShippingFee, FreeShippingThreshold);

        Assert.Equal(2940m, price.Subtotal);
        Assert.Equal(0m, price.ShippingFee);
        Assert.Equal(2940m, price.Total);
    }

    [Fact]
    public void Calculate_DecimalFractions_NoFloatingPointError()
    {
        // 0.1 × 3 用 double 計算會得到 0.30000000000000004
        var price = OrderPricing.Calculate(0.1m, 3, 0m, FreeShippingThreshold);

        Assert.Equal(0.3m, price.Subtotal);
    }
}
