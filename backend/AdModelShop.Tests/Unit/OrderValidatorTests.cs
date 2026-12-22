using AdModelShop.Api.Domain;

namespace AdModelShop.Tests.Unit;

public class OrderValidatorTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 22, 10, 0, 0, TimeSpan.FromHours(8));

    private static readonly User Vip = CreateUser(MemberTier.Vip);
    private static readonly User Regular = CreateUser(MemberTier.Regular);

    [Fact]
    public void Validate_AllRulesSatisfied_ReturnsNoErrors()
    {
        var errors = OrderValidator.Validate(CreateProduct(), Regular, quantity: 2, purchasedQuantity: 0, Now);

        Assert.Empty(errors);
    }

    [Fact]
    public void Validate_ProductNotFound_ReturnsOnlyProductNotFound()
    {
        var errors = OrderValidator.Validate(product: null, Regular, quantity: 0, purchasedQuantity: 0, Now);

        Assert.Equal([OrderErrorCode.ProductNotFound], Codes(errors));
    }

    [Fact]
    public void Validate_QuantityZero_ReturnsInvalidQuantity()
    {
        var errors = OrderValidator.Validate(CreateProduct(), Regular, quantity: 0, purchasedQuantity: 0, Now);

        Assert.Equal([OrderErrorCode.InvalidQuantity], Codes(errors));
    }

    [Fact]
    public void Validate_BeforeSaleStart_ReturnsNotOnSaleYet()
    {
        var product = CreateProduct(saleStartsAt: Now.AddSeconds(1));

        var errors = OrderValidator.Validate(product, Regular, quantity: 1, purchasedQuantity: 0, Now);

        var error = Assert.Single(errors);
        Assert.Equal(OrderErrorCode.NotOnSaleYet, error.Code);
        Assert.Contains("2026-12-22 10:00", error.Message);
    }

    [Fact]
    public void Validate_AtSaleStart_IsOnSale()
    {
        var product = CreateProduct(saleStartsAt: Now);

        var errors = OrderValidator.Validate(product, Regular, quantity: 1, purchasedQuantity: 0, Now);

        Assert.Empty(errors);
    }

    [Fact]
    public void Validate_NoStock_ReturnsOnlySoldOut()
    {
        var product = CreateProduct(stock: 0);

        var errors = OrderValidator.Validate(product, Regular, quantity: 1, purchasedQuantity: 0, Now);

        // 售完時不重複回報庫存不足
        Assert.Equal([OrderErrorCode.SoldOut], Codes(errors));
    }

    [Fact]
    public void Validate_VipOnlyProductByRegularMember_ReturnsMemberOnly()
    {
        var product = CreateProduct(vipOnly: true);

        var errors = OrderValidator.Validate(product, Regular, quantity: 1, purchasedQuantity: 0, Now);

        Assert.Equal([OrderErrorCode.MemberOnly], Codes(errors));
    }

    [Fact]
    public void Validate_VipOnlyProductByVipMember_ReturnsNoErrors()
    {
        var product = CreateProduct(vipOnly: true);

        var errors = OrderValidator.Validate(product, Vip, quantity: 1, purchasedQuantity: 0, Now);

        Assert.Empty(errors);
    }

    [Fact]
    public void Validate_PurchasedPlusQuantityEqualsLimit_ReturnsNoErrors()
    {
        var errors = OrderValidator.Validate(CreateProduct(purchaseLimit: 3), Regular, quantity: 1, purchasedQuantity: 2, Now);

        Assert.Empty(errors);
    }

    [Fact]
    public void Validate_PurchasedPlusQuantityExceedsLimit_ReturnsPurchaseLimitExceeded()
    {
        var errors = OrderValidator.Validate(CreateProduct(purchaseLimit: 3), Regular, quantity: 2, purchasedQuantity: 2, Now);

        var error = Assert.Single(errors);
        Assert.Equal(OrderErrorCode.PurchaseLimitExceeded, error.Code);
        Assert.Contains("還可以購買 1 個", error.Message);
    }

    [Fact]
    public void Validate_QuantityExceedsStock_ReturnsInsufficientStock()
    {
        var product = CreateProduct(stock: 2, purchaseLimit: 5);

        var errors = OrderValidator.Validate(product, Regular, quantity: 3, purchasedQuantity: 0, Now);

        var error = Assert.Single(errors);
        Assert.Equal(OrderErrorCode.InsufficientStock, error.Code);
        Assert.Contains("剩餘 2 個", error.Message);
    }

    [Fact]
    public void Validate_MultipleViolations_ReturnsAllErrors()
    {
        var product = CreateProduct(vipOnly: true, purchaseLimit: 2, saleStartsAt: Now.AddDays(1));

        var errors = OrderValidator.Validate(product, Regular, quantity: 3, purchasedQuantity: 0, Now);

        Assert.Equal(
            [OrderErrorCode.NotOnSaleYet, OrderErrorCode.MemberOnly, OrderErrorCode.PurchaseLimitExceeded],
            Codes(errors));
    }

    private static List<OrderErrorCode> Codes(IEnumerable<OrderValidationError> errors) =>
        errors.Select(error => error.Code).ToList();

    private static User CreateUser(MemberTier tier) => new()
    {
        Id = Guid.NewGuid(), Email = "user@example.com", Name = "測試會員", PasswordHash = "hash", Tier = tier,
    };

    private static Product CreateProduct(
        int stock = 10, int purchaseLimit = 3, bool vipOnly = false, DateTimeOffset? saleStartsAt = null) => new()
    {
        Code = "T001", Name = "測試商品", Category = ProductCategory.Tank, Scale = "1/35",
        Price = 1000m, Stock = stock, PurchaseLimit = purchaseLimit, VipOnly = vipOnly,
        ImageUrl = "/images/t001.webp", SaleStartsAt = saleStartsAt,
    };
}
