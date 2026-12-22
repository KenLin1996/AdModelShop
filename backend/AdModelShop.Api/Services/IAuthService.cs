using AdModelShop.Api.Dtos;

namespace AdModelShop.Api.Services;

public interface IAuthService
{
    Task<LoginResult> LoginAsync(string email, string password, CancellationToken cancellationToken = default);
}

/// <summary>
/// 帳密錯誤、鎖定都是預期中的結果，不是程式錯誤，所以用結果型別表達而不丟例外。
/// </summary>
public abstract record LoginResult
{
    private LoginResult() { }

    public sealed record Succeeded(LoginResponse Response) : LoginResult;

    public sealed record InvalidCredentials : LoginResult;

    public sealed record LockedOut(TimeSpan RetryAfter) : LoginResult;
}
