using AdModelShop.Api.Dtos;
using AdModelShop.Api.Infrastructure;
using AdModelShop.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace AdModelShop.Api.Controllers;

// 不需要 [Authorize]：Fallback Policy 已讓所有端點預設需要登入
[ApiController]
[Route("api/products")]
public sealed class ProductsController(ProductService productService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<ProductResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IReadOnlyList<ProductResponse>> GetAll(CancellationToken cancellationToken) =>
        await productService.GetAllAsync(cancellationToken);

    [HttpGet("{code}")]
    [ProducesResponseType<ProductDetailResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetByCode(string code, CancellationToken cancellationToken)
    {
        var product = await productService.GetDetailAsync(code, User.GetUserId(), cancellationToken);
        return product is null
            ? Problem(statusCode: StatusCodes.Status404NotFound, title: "找不到此商品")
            : Ok(product);
    }
}
