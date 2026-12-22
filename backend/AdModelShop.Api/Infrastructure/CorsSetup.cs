using AdModelShop.Api.Controllers;
using AdModelShop.Api.Options;
using Microsoft.AspNetCore.Cors.Infrastructure;
using Microsoft.Extensions.Options;
using Microsoft.Net.Http.Headers;

namespace AdModelShop.Api.Infrastructure;

public static class CorsSetup
{
    public static IServiceCollection AddCorsAllowlist(this IServiceCollection services)
    {
        services.AddOptions<CorsAllowlistOptions>()
            .BindConfiguration(CorsAllowlistOptions.SectionName)
            .Validate(options => options.AllowedOrigins.All(IsValidOrigin),
                "Cors:AllowedOrigins 每一筆都必須是完整來源（例：https://shop.example.com），不能是 *，也不能帶路徑或結尾斜線")
            .ValidateOnStart();

        services.AddCors();

        // 等 DI 建好才讀設定，讓設定檔、環境變數與測試都能覆寫白名單
        services.AddOptions<CorsOptions>()
            .Configure<IOptions<CorsAllowlistOptions>>((cors, allowlist) =>
                cors.AddDefaultPolicy(policy => policy
                    // 清單是空的就等於不允許任何跨來源呼叫，與沒開 CORS 相同
                    .WithOrigins(allowlist.Value.AllowedOrigins)
                    .WithMethods(HttpMethods.Get, HttpMethods.Post)
                    .WithHeaders(HeaderNames.Authorization, HeaderNames.ContentType, OrdersController.IdempotencyKeyHeader)
                    // 跨來源時瀏覽器預設不讓前端讀這兩個標頭，但前端需要訂單網址與 429 的等待秒數
                    .WithExposedHeaders(HeaderNames.Location, HeaderNames.RetryAfter)));
        // 不呼叫 AllowCredentials：token 放在 Authorization 標頭，不使用 Cookie

        return services;
    }

    private static bool IsValidOrigin(string origin) =>
        Uri.TryCreate(origin, UriKind.Absolute, out var uri)
        && (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp)
        && string.Equals(uri.GetLeftPart(UriPartial.Authority), origin, StringComparison.OrdinalIgnoreCase);
}
