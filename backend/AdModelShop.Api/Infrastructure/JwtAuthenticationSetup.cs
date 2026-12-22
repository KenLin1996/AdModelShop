using System.Text;
using AdModelShop.Api.Options;
using AdModelShop.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace AdModelShop.Api.Infrastructure;

public static class JwtAuthenticationSetup
{
    public static IServiceCollection AddJwtAuthentication(this IServiceCollection services)
    {
        services.AddOptions<JwtOptions>()
            .BindConfiguration(JwtOptions.SectionName)
            .ValidateDataAnnotations()
            .ValidateOnStart();

        services.AddSingleton<ITokenService, JwtTokenService>();

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer();

        // 透過 Options 設定 JwtBearer，等到 DI 建好才讀 JwtOptions，測試覆寫的設定也能生效
        services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
            .Configure<IOptions<JwtOptions>, TimeProvider>((bearer, jwtOptions, timeProvider) =>
            {
                var jwt = jwtOptions.Value;

                // 保留 sub、name 等原始名稱，不轉成 .NET 的長 URI 格式
                bearer.MapInboundClaims = false;
                bearer.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidIssuer = jwt.Issuer,
                    ValidAudience = jwt.Audience,
                    IssuerSigningKey = CreateSigningKey(jwt.SigningKey),
                    ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
                    NameClaimType = JwtRegisteredClaimNames.Name,
                    // 預設容許 5 分鐘時間誤差，會讓 15 分鐘的 token 實際可用 20 分鐘
                    ClockSkew = TimeSpan.FromSeconds(30),
                    // 內建的到期判斷固定使用系統時間，與簽發用的 TimeProvider 不一致；
                    // 改用同一個時鐘，測試換成假時間時才能驗證「過期後被拒絕」
                    LifetimeValidator = (notBefore, expires, _, parameters) =>
                        IsWithinLifetime(timeProvider.GetUtcNow().UtcDateTime, notBefore, expires, parameters.ClockSkew),
                };
            });

        // 預設所有端點都要登入，不需要登入的端點必須明確標示 [AllowAnonymous]，避免漏加 [Authorize]
        services.AddAuthorizationBuilder()
            .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

        return services;
    }

    // 沒有到期時間的 token 一律拒絕，避免永久有效的 token
    public static bool IsWithinLifetime(DateTime utcNow, DateTime? notBefore, DateTime? expires, TimeSpan clockSkew) =>
        expires is { } expiresAt
        && utcNow < expiresAt + clockSkew
        && (notBefore is not { } notBeforeAt || utcNow >= notBeforeAt - clockSkew);

    public static SymmetricSecurityKey CreateSigningKey(string signingKey) =>
        new(Encoding.UTF8.GetBytes(signingKey));
}
