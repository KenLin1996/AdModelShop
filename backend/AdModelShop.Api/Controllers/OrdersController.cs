using AdModelShop.Api.Dtos;
using AdModelShop.Api.Infrastructure;
using AdModelShop.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace AdModelShop.Api.Controllers;

[ApiController]
[Route("api/orders")]
public sealed class OrdersController(OrderService orderService) : ControllerBase
{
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
            OrderValidationResult.Failed failed => ValidationFailed(failed),
            _ => throw new InvalidOperationException($"未處理的檢核結果：{result.GetType().Name}"),
        };
    }

    // 400 是「請求格式寫錯」，422 是「格式正確但業務規則不允許」，前端可依狀態碼分開處理
    private ObjectResult ValidationFailed(OrderValidationResult.Failed failed)
    {
        var problem = Problem(statusCode: StatusCodes.Status422UnprocessableEntity, title: "訂單檢核未通過");
        ((ProblemDetails)problem.Value!).Extensions["errors"] =
            failed.Errors.Select(error => new OrderErrorResponse(error.Code, error.Message)).ToList();
        return problem;
    }
}
