using AdModelShop.Api.Domain;
using AdModelShop.Api.Dtos;
using AdModelShop.Api.Infrastructure;
using AdModelShop.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace AdModelShop.Api.Controllers;

[ApiController]
[Route("api/orders")]
public sealed class OrdersController(OrderService orderService) : ControllerBase
{
    public const string IdempotencyKeyHeader = "Idempotency-Key";

    /// <summary>Step 2：檢核訂單並回傳摘要，不扣庫存。</summary>
    [HttpPost("validate")]
    [ProducesResponseType<OrderSummaryResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Validate(OrderRequest request, CancellationToken cancellationToken)
    {
        var result = await orderService.ValidateAsync(User.GetUserId(), request, cancellationToken);

        return result switch
        {
            OrderValidationResult.Passed passed => Ok(passed.Summary),
            OrderValidationResult.Failed failed => BusinessRuleFailed("訂單檢核未通過", failed.Errors),
            _ => throw new InvalidOperationException($"未處理的檢核結果：{result.GetType().Name}"),
        };
    }

    /// <summary>Step 3：建立訂單。前端在進入確認頁時產生 Idempotency-Key，重試時沿用同一個。</summary>
    [HttpPost]
    [EnableRateLimiting(RateLimitingSetup.CreateOrderPolicy)]
    [ProducesResponseType<OrderResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Create(
        OrderRequest request,
        [FromHeader(Name = IdempotencyKeyHeader)] string? idempotencyKey,
        CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(idempotencyKey, out var key))
        {
            return Problem(statusCode: StatusCodes.Status400BadRequest,
                title: $"缺少或無效的 {IdempotencyKeyHeader}，請提供 UUID 格式的值");
        }

        var result = await orderService.CreateAsync(User.GetUserId(), key, request, cancellationToken);

        return result switch
        {
            CreateOrderResult.Created created => CreatedAtAction(nameof(GetById), new { id = created.Order.Id }, created.Order),
            CreateOrderResult.Failed failed => BusinessRuleFailed("訂單建立失敗", failed.Errors),
            _ => throw new InvalidOperationException($"未處理的建立結果：{result.GetType().Name}"),
        };
    }

    /// <summary>我的訂單：只回傳目前登入者的訂單，新的在前。</summary>
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<OrderResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> List(CancellationToken cancellationToken) =>
        Ok(await orderService.ListAsync(User.GetUserId(), cancellationToken));

    [HttpGet("{id}")]
    [ProducesResponseType<OrderResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetById(string id, CancellationToken cancellationToken)
    {
        // 別人的訂單也回 404 而不是 403：回 403 等於告訴對方這個編號存在
        var order = await orderService.GetAsync(User.GetUserId(), id, cancellationToken);
        return order is null
            ? Problem(statusCode: StatusCodes.Status404NotFound, title: "找不到此訂單")
            : Ok(order);
    }

    /// <summary>取消待付款的訂單，加回庫存。已取消的訂單再取消一次會直接回傳該訂單。</summary>
    [HttpPost("{id}/cancel")]
    [ProducesResponseType<OrderResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Cancel(string id, CancellationToken cancellationToken)
    {
        var order = await orderService.CancelAsync(User.GetUserId(), id, cancellationToken);
        return order is null
            ? Problem(statusCode: StatusCodes.Status404NotFound, title: "找不到此訂單")
            : Ok(order);
    }

    // 400 是「請求格式寫錯」，422 是「格式正確但業務規則不允許」，前端可依狀態碼分開處理
    private ObjectResult BusinessRuleFailed(string title, IEnumerable<OrderValidationError> errors)
    {
        var problem = Problem(statusCode: StatusCodes.Status422UnprocessableEntity, title: title);
        ((ProblemDetails)problem.Value!).Extensions["errors"] =
            errors.Select(error => new OrderErrorResponse(error.Code, error.Message)).ToList();
        return problem;
    }
}
