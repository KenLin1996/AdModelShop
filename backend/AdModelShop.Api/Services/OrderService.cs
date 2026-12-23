using AdModelShop.Api.Domain;
using AdModelShop.Api.Dtos;
using AdModelShop.Api.Infrastructure;
using AdModelShop.Api.Options;
using AdModelShop.Api.Repositories;
using Microsoft.Extensions.Options;

namespace AdModelShop.Api.Services;

public sealed class OrderService(
    IProductRepository products,
    IUserRepository users,
    IStockService stock,
    IOrderRepository orders,
    IOrderIdGenerator orderIdGenerator,
    IIdempotencyStore<CreateOrderResult> idempotencyStore,
    IOptions<ShopOptions> shopOptions,
    TimeProvider timeProvider,
    ILogger<OrderService> logger)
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

    /// <summary>
    /// Step 3：建立訂單。同一個 Idempotency-Key 只會真正執行一次，重送與同時重複的請求都拿到同一個結果。
    /// </summary>
    public async Task<CreateOrderResult> CreateAsync(
        Guid userId, Guid idempotencyKey, OrderRequest request, CancellationToken cancellationToken = default)
    {
        var fingerprint = $"{request.ProductCode.Trim().ToUpperInvariant()}:{request.Quantity}";

        // 不把這次請求的 CancellationToken 傳進去：同一個 key 的其他請求會等這個結果，
        // 第一個用戶端斷線時不能讓大家一起被取消；而且扣完庫存後中途取消，會留下沒有訂單的扣除
        var result = await idempotencyStore.GetOrExecuteAsync(
            userId, idempotencyKey, fingerprint, () => CreateOnceAsync(userId, request));

        return result switch
        {
            IdempotencyResult<CreateOrderResult>.Completed completed => completed.Value,
            IdempotencyResult<CreateOrderResult>.KeyReused => new CreateOrderResult.Failed(
                [new OrderValidationError(OrderErrorCode.IdempotencyKeyReused, "此 Idempotency-Key 已用於不同的訂單內容")]),
            _ => throw new InvalidOperationException($"未處理的 Idempotency 結果：{result.GetType().Name}"),
        };
    }

    /// <summary>只能查自己的訂單；別人的訂單與不存在的訂單一樣回 null，不透露訂單是否存在。</summary>
    public async Task<OrderResponse?> GetAsync(Guid userId, string orderId, CancellationToken cancellationToken = default)
    {
        var order = await orders.FindByIdAsync(orderId, cancellationToken);
        return order is not null && order.UserId == userId ? OrderResponse.From(order) : null;
    }

    /// <summary>目前使用者的訂單清單；使用者 Id 一律取自 token，不接受前端指定，所以查不到別人的訂單。</summary>
    public async Task<IReadOnlyList<OrderResponse>> ListAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var userOrders = await orders.FindByUserAsync(userId, cancellationToken);
        return userOrders.Select(OrderResponse.From).ToList();
    }

    /// <summary>
    /// 取消待付款的訂單並加回庫存。只能取消自己的訂單，別人的與不存在的一樣回 null。
    /// 重複取消（連點、斷線重送）回傳已取消的訂單而不是錯誤，庫存也只會加回一次。
    /// </summary>
    public async Task<OrderResponse?> CancelAsync(Guid userId, string orderId, CancellationToken cancellationToken = default)
    {
        var order = await orders.FindByIdAsync(orderId, cancellationToken);
        if (order is null || order.UserId != userId)
        {
            return null;
        }

        // 只有把狀態從「待付款」改成「已取消」的那一個請求會加回庫存；
        // 同時送來的其他取消請求改狀態會失敗，直接回傳目前的訂單
        if (await orders.TryChangeStatusAsync(order.Id, OrderStatus.PendingPayment, OrderStatus.Cancelled, cancellationToken))
        {
            // 商品不會被刪除；換成資料庫時，改狀態與加回庫存放在同一個交易
            var product = await products.FindByCodeAsync(order.ProductCode, cancellationToken)
                ?? throw new InvalidOperationException($"找不到訂單的商品：{order.ProductCode}");
            await stock.ReleaseAsync(product, userId, order.Quantity, cancellationToken);
            logger.LogInformation("取消訂單 {OrderId} {ProductCode} 加回數量 {Quantity}",
                order.Id, order.ProductCode, order.Quantity);
        }

        var current = await orders.FindByIdAsync(order.Id, cancellationToken);
        return OrderResponse.From(current!);
    }

    private async Task<CreateOrderResult> CreateOnceAsync(Guid userId, OrderRequest request)
    {
        var user = await users.FindByIdAsync(userId)
            ?? throw new InvalidOperationException("找不到目前登入的使用者");
        var product = await products.FindByCodeAsync(request.ProductCode);
        var now = timeProvider.GetUtcNow();

        if (product is null)
        {
            return new CreateOrderResult.Failed(OrderValidator.Validate(null, user, request.Quantity, 0, now));
        }

        // Step 2 的檢核結果可能已經過時，這裡在商品鎖內重新檢核並扣庫存
        var reservation = await stock.ReserveAsync(product, user, request.Quantity, now);
        if (!reservation.Succeeded)
        {
            logger.LogInformation("建立訂單被拒 {MaskedEmail} {ProductCode} {ErrorCodes}",
                EmailMasker.Mask(user.Email), product.Code, reservation.Errors.Select(error => error.Code));
            return new CreateOrderResult.Failed(reservation.Errors);
        }

        // 已扣庫存但存檔失敗時需要補償；記憶體存檔不會失敗，換成資料庫後改為同一個交易處理
        var options = shopOptions.Value;
        var price = OrderPricing.Calculate(product.Price, request.Quantity, options.ShippingFee, options.FreeShippingThreshold);
        var order = new Order
        {
            Id = orderIdGenerator.Next(now),
            UserId = user.Id,
            ProductCode = product.Code,
            ProductName = product.Name,
            UnitPrice = product.Price,
            Quantity = request.Quantity,
            Subtotal = price.Subtotal,
            ShippingFee = price.ShippingFee,
            Total = price.Total,
            Status = OrderStatus.PendingPayment,
            CreatedAt = now,
        };
        await orders.AddAsync(order);

        logger.LogInformation("建立訂單 {OrderId} {MaskedEmail} {ProductCode} 數量 {Quantity} 總額 {Total}",
            order.Id, EmailMasker.Mask(user.Email), order.ProductCode, order.Quantity, order.Total);
        return new CreateOrderResult.Created(OrderResponse.From(order));
    }
}

public abstract record OrderValidationResult
{
    private OrderValidationResult() { }

    public sealed record Passed(OrderSummaryResponse Summary) : OrderValidationResult;

    public sealed record Failed(IReadOnlyList<OrderValidationError> Errors) : OrderValidationResult;
}

public abstract record CreateOrderResult
{
    private CreateOrderResult() { }

    public sealed record Created(OrderResponse Order) : CreateOrderResult;

    public sealed record Failed(IReadOnlyList<OrderValidationError> Errors) : CreateOrderResult;
}
