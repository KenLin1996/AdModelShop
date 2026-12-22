using AdModelShop.Api.Domain;
using AdModelShop.Api.Dtos;
using AdModelShop.Api.Options;
using AdModelShop.Api.Repositories;
using Microsoft.Extensions.Options;

namespace AdModelShop.Api.Services;

public sealed class OrderService(
    IProductRepository products,
    IUserRepository users,
    IStockService stock,
    IOptions<ShopOptions> shopOptions,
    TimeProvider timeProvider)
{
    /// <summary>
    /// 只檢核、不扣庫存。讀到的庫存與已購數量是當下的快照：
    /// 確認頁顯示之後可能已被別人買走，所以建立訂單時會在商品鎖內重新檢核。
    /// </summary>
    public async Task<OrderValidationResult> ValidateAsync(Guid userId, OrderRequest request, CancellationToken cancellationToken = default)
    {
        // 會員等級以使用者資料為準，不採用 token 裡的值（token 最多有 15 分鐘的落差）
        var user = await users.FindByIdAsync(userId, cancellationToken)
            ?? throw new InvalidOperationException("找不到目前登入的使用者");
        var product = await products.FindByCodeAsync(request.ProductCode, cancellationToken);
        var purchased = product is null
            ? 0
            : await stock.GetPurchasedQuantityAsync(userId, product.Code, cancellationToken);

        var errors = OrderValidator.Validate(product, user, request.Quantity, purchased, timeProvider.GetUtcNow());
        if (errors.Count > 0)
        {
            return new OrderValidationResult.Failed(errors);
        }

        var options = shopOptions.Value;
        var price = OrderPricing.Calculate(product!.Price, request.Quantity, options.ShippingFee, options.FreeShippingThreshold);
        return new OrderValidationResult.Passed(new OrderSummaryResponse(
            product.Code, product.Name, product.Price, request.Quantity,
            price.Subtotal, price.ShippingFee, price.Total,
            RemainingStock: product.Stock,
            RemainingLimit: product.PurchaseLimit - purchased));
    }
}

public abstract record OrderValidationResult
{
    private OrderValidationResult() { }

    public sealed record Passed(OrderSummaryResponse Summary) : OrderValidationResult;

    public sealed record Failed(IReadOnlyList<OrderValidationError> Errors) : OrderValidationResult;
}
