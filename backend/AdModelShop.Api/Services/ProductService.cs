using AdModelShop.Api.Domain;
using AdModelShop.Api.Dtos;
using AdModelShop.Api.Options;
using AdModelShop.Api.Repositories;
using Microsoft.Extensions.Options;

namespace AdModelShop.Api.Services;

public sealed class ProductService(
    IProductRepository products,
    IStockService stock,
    IOptions<ShopOptions> shopOptions,
    TimeProvider timeProvider)
{
    public async Task<IReadOnlyList<ProductResponse>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        var now = timeProvider.GetUtcNow();
        var all = await products.GetAllAsync(cancellationToken);
        return all.Select(product => ToResponse(product, now)).ToList();
    }

    public async Task<ProductDetailResponse?> GetDetailAsync(string code, Guid userId, CancellationToken cancellationToken = default)
    {
        var product = await products.FindByCodeAsync(code, cancellationToken);
        if (product is null)
        {
            return null;
        }

        var purchased = await stock.GetPurchasedQuantityAsync(userId, product.Code, cancellationToken);
        return new ProductDetailResponse(
            ToResponse(product, timeProvider.GetUtcNow()),
            purchased,
            Math.Max(0, product.PurchaseLimit - purchased),
            new ShippingRule(shopOptions.Value.ShippingFee, shopOptions.Value.FreeShippingThreshold));
    }

    // 庫存在鎖外讀取只是當下的快照（int 讀取本身是原子的），用於顯示；正確性由建立訂單時的商品鎖保證
    private static ProductResponse ToResponse(Product product, DateTimeOffset now) => new()
    {
        Code = product.Code,
        Name = product.Name,
        Category = product.Category,
        Scale = product.Scale,
        Price = product.Price,
        Stock = product.Stock,
        PurchaseLimit = product.PurchaseLimit,
        VipOnly = product.VipOnly,
        Status = product.GetStatus(now),
        SaleStartsAt = product.SaleStartsAt,
        ImageUrl = product.ImageUrl,
    };
}
