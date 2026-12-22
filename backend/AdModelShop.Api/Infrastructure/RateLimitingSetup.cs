using System.Globalization;
using System.Security.Claims;
using System.Threading.RateLimiting;
using AdModelShop.Api.Options;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.Net.Http.Headers;

namespace AdModelShop.Api.Infrastructure;

public static class RateLimitingSetup
{
    public const string CreateOrderPolicy = "create-order";

    public static IServiceCollection AddCreateOrderRateLimiting(this IServiceCollection services)
    {
        services.AddOptions<CreateOrderRateLimitOptions>()
            .BindConfiguration(CreateOrderRateLimitOptions.SectionName)
            .ValidateDataAnnotations()
            .ValidateOnStart();

        services.AddRateLimiter(_ => { });

        // 等 DI 建好才讀設定，測試可以覆寫限制次數
        services.AddOptions<RateLimiterOptions>()
            .Configure<IOptions<CreateOrderRateLimitOptions>>((limiter, rateLimitOptions) =>
            {
                var options = rateLimitOptions.Value;

                // 依使用者分別計算：一個人狂按不會擋到別人；依 IP 的話，共用 IP 的人會一起被擋
                limiter.AddPolicy(CreateOrderPolicy, httpContext => RateLimitPartition.GetTokenBucketLimiter(
                    partitionKey: httpContext.User.FindFirstValue(JwtRegisteredClaimNames.Sub) ?? "anonymous",
                    factory: _ => new TokenBucketRateLimiterOptions
                    {
                        TokenLimit = options.TokenLimit,
                        TokensPerPeriod = options.TokensPerPeriod,
                        ReplenishmentPeriod = TimeSpan.FromSeconds(options.ReplenishmentSeconds),
                        // 不排隊，超過就馬上回 429，讓前端顯示倒數；排隊會讓請求卡住、佔用連線
                        QueueLimit = 0,
                        AutoReplenishment = true,
                    }));

                limiter.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
                limiter.OnRejected = async (context, cancellationToken) =>
                {
                    var httpContext = context.HttpContext;
                    var retryAfter = context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var wait)
                        ? wait
                        : TimeSpan.FromSeconds(options.ReplenishmentSeconds);
                    var seconds = Math.Max(1, (int)Math.Ceiling(retryAfter.TotalSeconds));
                    httpContext.Response.Headers[HeaderNames.RetryAfter] = seconds.ToString(CultureInfo.InvariantCulture);

                    httpContext.RequestServices.GetRequiredService<ILoggerFactory>()
                        .CreateLogger(typeof(RateLimitingSetup))
                        .LogWarning("下單請求過於頻繁 {UserId}，{RetryAfterSeconds} 秒後可再試",
                            httpContext.User.FindFirstValue(JwtRegisteredClaimNames.Sub), seconds);

                    await httpContext.RequestServices.GetRequiredService<IProblemDetailsService>().WriteAsync(new ProblemDetailsContext
                    {
                        HttpContext = httpContext,
                        ProblemDetails = new ProblemDetails
                        {
                            Status = StatusCodes.Status429TooManyRequests,
                            Title = $"目前購買人數眾多，請 {seconds} 秒後再試",
                        },
                    });
                };
            });

        return services;
    }
}
