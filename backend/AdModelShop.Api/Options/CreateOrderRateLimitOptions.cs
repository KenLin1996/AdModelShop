using System.ComponentModel.DataAnnotations;

namespace AdModelShop.Api.Options;

/// <summary>
/// 建立訂單的 Token Bucket 限流（依使用者）。預設：桶子 5 個，每 2 秒補 1 個，約等於每 10 秒 5 次。
/// </summary>
public sealed class CreateOrderRateLimitOptions
{
    public const string SectionName = "RateLimit:CreateOrder";

    /// <summary>桶子容量：允許短時間連續送出的次數。</summary>
    [Range(1, 100_000)]
    public int TokenLimit { get; set; } = 5;

    [Range(1, 100_000)]
    public int TokensPerPeriod { get; set; } = 1;

    [Range(1, 3600)]
    public int ReplenishmentSeconds { get; set; } = 2;
}
