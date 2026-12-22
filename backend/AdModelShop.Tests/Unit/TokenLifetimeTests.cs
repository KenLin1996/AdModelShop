using AdModelShop.Api.Infrastructure;

namespace AdModelShop.Tests.Unit;

/// <summary>
/// 到期判斷取代了內建的驗證邏輯，邊界值都要測，避免過期 token 被放行。
/// </summary>
public class TokenLifetimeTests
{
    private static readonly DateTime IssuedAt = new(2026, 12, 22, 2, 0, 0, DateTimeKind.Utc);
    private static readonly DateTime ExpiresAt = IssuedAt.AddMinutes(15);
    private static readonly TimeSpan Skew = TimeSpan.FromSeconds(30);

    [Fact]
    public void IsWithinLifetime_BeforeExpiry_ReturnsTrue()
    {
        Assert.True(JwtAuthenticationSetup.IsWithinLifetime(ExpiresAt.AddSeconds(-1), IssuedAt, ExpiresAt, Skew));
    }

    [Fact]
    public void IsWithinLifetime_AfterExpiryWithinSkew_ReturnsTrue()
    {
        Assert.True(JwtAuthenticationSetup.IsWithinLifetime(ExpiresAt.AddSeconds(29), IssuedAt, ExpiresAt, Skew));
    }

    [Fact]
    public void IsWithinLifetime_AtExpiryPlusSkew_ReturnsFalse()
    {
        Assert.False(JwtAuthenticationSetup.IsWithinLifetime(ExpiresAt + Skew, IssuedAt, ExpiresAt, Skew));
    }

    [Fact]
    public void IsWithinLifetime_BeforeNotBeforeBeyondSkew_ReturnsFalse()
    {
        Assert.False(JwtAuthenticationSetup.IsWithinLifetime(IssuedAt.AddSeconds(-31), IssuedAt, ExpiresAt, Skew));
    }

    [Fact]
    public void IsWithinLifetime_NoExpiry_ReturnsFalse()
    {
        Assert.False(JwtAuthenticationSetup.IsWithinLifetime(IssuedAt, IssuedAt, expires: null, Skew));
    }
}
