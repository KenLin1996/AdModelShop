using System.Security.Claims;
using Microsoft.IdentityModel.JsonWebTokens;

namespace AdModelShop.Api.Infrastructure;

public static class ClaimsPrincipalExtensions
{
    /// <summary>
    /// 取得目前登入者的 Id。只用在需要登入的端點，token 已通過驗證，
    /// 缺少 sub 代表簽發端有問題，屬於程式錯誤，直接丟例外交給全域例外處理。
    /// </summary>
    public static Guid GetUserId(this ClaimsPrincipal user) =>
        Guid.TryParse(user.FindFirstValue(JwtRegisteredClaimNames.Sub), out var userId)
            ? userId
            : throw new InvalidOperationException("token 缺少有效的使用者 Id");
}
