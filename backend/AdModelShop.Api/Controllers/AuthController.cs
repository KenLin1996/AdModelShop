using System.Globalization;
using System.Security.Claims;
using AdModelShop.Api.Domain;
using AdModelShop.Api.Dtos;
using AdModelShop.Api.Repositories;
using AdModelShop.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.Net.Http.Headers;

namespace AdModelShop.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(IAuthService authService, IUserRepository users) : ControllerBase
{
    [HttpPost("login")]
    [AllowAnonymous]
    [ProducesResponseType<LoginResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Login(LoginRequest request, CancellationToken cancellationToken)
    {
        var result = await authService.LoginAsync(request.Email, request.Password, cancellationToken);

        return result switch
        {
            LoginResult.Succeeded succeeded => Ok(succeeded.Response),
            LoginResult.InvalidCredentials => ProblemWithCode(
                StatusCodes.Status401Unauthorized, "帳號或密碼錯誤", AuthErrorCode.InvalidCredentials),
            LoginResult.LockedOut lockedOut => LockedOut(lockedOut.RetryAfter),
            _ => throw new InvalidOperationException($"未處理的登入結果：{result.GetType().Name}"),
        };
    }

    [HttpGet("me")]
    [ProducesResponseType<UserSummary>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Me(CancellationToken cancellationToken)
    {
        // token 簽章有效但帳號已不存在（例如被刪除）時，一樣視為未登入
        if (!Guid.TryParse(User.FindFirstValue(JwtRegisteredClaimNames.Sub), out var userId)
            || await users.FindByIdAsync(userId, cancellationToken) is not { } user)
        {
            return Unauthorized();
        }

        return Ok(UserSummary.From(user));
    }

    private ObjectResult LockedOut(TimeSpan retryAfter)
    {
        // 無條件進位，避免前端倒數結束時其實還沒解鎖
        var seconds = (int)Math.Ceiling(retryAfter.TotalSeconds);
        Response.Headers[HeaderNames.RetryAfter] = seconds.ToString(CultureInfo.InvariantCulture);

        return ProblemWithCode(StatusCodes.Status429TooManyRequests,
            "登入失敗次數過多，帳號已暫時鎖定，請稍後再試", AuthErrorCode.LoginLocked);
    }

    private ObjectResult ProblemWithCode(int statusCode, string title, AuthErrorCode code)
    {
        var problem = Problem(statusCode: statusCode, title: title);
        ((ProblemDetails)problem.Value!).Extensions["code"] = code;
        return problem;
    }
}
