using AdModelShop.Api.Domain;
using AdModelShop.Api.Options;
using AdModelShop.Api.Services;
using Microsoft.Extensions.Time.Testing;
using Microsoft.IdentityModel.JsonWebTokens;

namespace AdModelShop.Tests.Unit;

public class JwtTokenServiceTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 22, 10, 0, 0, TimeSpan.Zero);

    private static readonly User User = new()
    {
        Id = Guid.Parse("8f6d3c2a-1b4e-4f7a-9c5d-2e8b1a6f4c01"),
        Email = "vip@example.com",
        Name = "王小明",
        PasswordHash = "hash",
        Tier = MemberTier.Vip,
    };

    private readonly JwtTokenService _service = new(
        Microsoft.Extensions.Options.Options.Create(new JwtOptions
        {
            Issuer = "test-issuer",
            Audience = "test-audience",
            SigningKey = "unit-test-signing-key-0123456789abcdef",
            AccessTokenMinutes = 15,
        }),
        new FakeTimeProvider(Now));

    [Fact]
    public void CreateAccessToken_ValidUser_ExpiresAfterConfiguredMinutes()
    {
        var token = _service.CreateAccessToken(User);

        Assert.Equal(Now.AddMinutes(15), token.ExpiresAt);
        Assert.Equal(Now.AddMinutes(15).UtcDateTime, new JsonWebToken(token.Value).ValidTo);
    }

    [Fact]
    public void CreateAccessToken_ValidUser_ContainsIdentityClaims()
    {
        var jwt = new JsonWebToken(_service.CreateAccessToken(User).Value);

        Assert.Equal(User.Id.ToString(), jwt.Subject);
        Assert.Equal("王小明", jwt.GetClaim(JwtRegisteredClaimNames.Name).Value);
        Assert.Equal("Vip", jwt.GetClaim("tier").Value);
        Assert.Equal("test-issuer", jwt.Issuer);
        Assert.Contains("test-audience", jwt.Audiences);
    }

    [Fact]
    public void CreateAccessToken_ValidUser_DoesNotContainEmail()
    {
        var jwt = new JsonWebToken(_service.CreateAccessToken(User).Value);

        // JWT 內容任何人都能解碼，不能出現個資
        Assert.DoesNotContain(jwt.Claims, claim => claim.Value.Contains("example.com"));
    }

    [Fact]
    public void CreateAccessToken_CalledTwice_UsesDifferentTokenIds()
    {
        var first = new JsonWebToken(_service.CreateAccessToken(User).Value);
        var second = new JsonWebToken(_service.CreateAccessToken(User).Value);

        Assert.NotEqual(first.Id, second.Id);
    }
}
