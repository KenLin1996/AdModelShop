using AdModelShop.Api.Domain;

namespace AdModelShop.Api.Services;

public interface ITokenService
{
    AccessToken CreateAccessToken(User user);
}

public sealed record AccessToken(string Value, DateTimeOffset ExpiresAt);
