using AdModelShop.Api.Domain;

namespace AdModelShop.Tests.Unit;

public class ProductStatusTests
{
    private static readonly DateTimeOffset SaleStartsAt = new(2027, 1, 1, 10, 0, 0, TimeSpan.FromHours(8));

    [Fact]
    public void GetStatus_BeforeSaleStart_ReturnsNotOnSaleYet()
    {
        var product = CreateProduct(stock: 10, SaleStartsAt);

        Assert.Equal(ProductStatus.NotOnSaleYet, product.GetStatus(SaleStartsAt.AddSeconds(-1)));
    }

    [Fact]
    public void GetStatus_AtSaleStart_ReturnsOnSale()
    {
        var product = CreateProduct(stock: 10, SaleStartsAt);

        Assert.Equal(ProductStatus.OnSale, product.GetStatus(SaleStartsAt));
    }

    [Fact]
    public void GetStatus_NoSaleStartWithStock_ReturnsOnSale()
    {
        var product = CreateProduct(stock: 1, saleStartsAt: null);

        Assert.Equal(ProductStatus.OnSale, product.GetStatus(SaleStartsAt));
    }

    [Fact]
    public void GetStatus_NoStock_ReturnsSoldOut()
    {
        var product = CreateProduct(stock: 0, saleStartsAt: null);

        Assert.Equal(ProductStatus.SoldOut, product.GetStatus(SaleStartsAt));
    }

    [Fact]
    public void GetStatus_BeforeSaleStartWithNoStock_ReturnsNotOnSaleYet()
    {
        var product = CreateProduct(stock: 0, SaleStartsAt);

        Assert.Equal(ProductStatus.NotOnSaleYet, product.GetStatus(SaleStartsAt.AddDays(-1)));
    }

    private static Product CreateProduct(int stock, DateTimeOffset? saleStartsAt) => new()
    {
        Code = "T001",
        Name = "測試商品",
        Category = ProductCategory.Tank,
        Scale = "1/35",
        Price = 1000m,
        Stock = stock,
        PurchaseLimit = 1,
        VipOnly = false,
        ImageUrl = "/images/t001.webp",
        SaleStartsAt = saleStartsAt,
    };
}
