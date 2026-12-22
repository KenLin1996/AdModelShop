using AdModelShop.Api.Domain;
using AdModelShop.Api.Dtos;
using AdModelShop.Api.Infrastructure;
using AdModelShop.Api.Repositories;
using Microsoft.AspNetCore.Identity;

namespace AdModelShop.Api.Services;

public sealed class AuthService(
    IUserRepository users,
    IPasswordHasher<User> passwordHasher,
    ILoginAttemptTracker attemptTracker,
    ITokenService tokenService,
    ILogger<AuthService> logger) : IAuthService
{
    private static readonly User DummyUser = new()
    {
        Id = Guid.Empty, Email = "", Name = "", PasswordHash = "", Tier = MemberTier.Regular,
    };

    // 帳號不存在時拿來比對的假雜湊。PBKDF2 每次要數十毫秒，所以只算一次；
    // 多個請求同時第一次使用時可能重複計算，結果一樣，不影響正確性
    private static string? s_dummyPasswordHash;

    public async Task<LoginResult> LoginAsync(string email, string password, CancellationToken cancellationToken = default)
    {
        var maskedEmail = EmailMasker.Mask(email);

        // 鎖定期間連密碼比對都不做，就算密碼正確也擋下
        var lockout = attemptTracker.GetStatus(email);
        if (lockout.IsLocked)
        {
            logger.LogWarning("登入被拒：帳號鎖定中 {MaskedEmail}，剩餘 {RetryAfterSeconds} 秒",
                maskedEmail, (int)lockout.RetryAfter.TotalSeconds);
            return new LoginResult.LockedOut(lockout.RetryAfter);
        }

        var user = await users.FindByEmailAsync(email, cancellationToken);

        // 不能寫成 user is null || !VerifyPassword(...)：|| 會短路，帳號不存在時就跳過比對，
        // 回應時間的差異會讓攻擊者分辨出帳號是否存在
        var passwordMatches = VerifyPassword(user, password);
        if (user is null || !passwordMatches)
        {
            var status = attemptTracker.RecordFailure(email);
            if (status.IsLocked)
            {
                logger.LogWarning("登入失敗次數過多，鎖定帳號 {MaskedEmail} {LockoutSeconds} 秒",
                    maskedEmail, (int)status.RetryAfter.TotalSeconds);
                return new LoginResult.LockedOut(status.RetryAfter);
            }

            logger.LogWarning("登入失敗 {MaskedEmail}", maskedEmail);
            return new LoginResult.InvalidCredentials();
        }

        attemptTracker.Reset(email);
        var token = tokenService.CreateAccessToken(user);
        logger.LogInformation("登入成功 {MaskedEmail} {UserId}", maskedEmail, user.Id);

        return new LoginResult.Succeeded(new LoginResponse(token.Value, token.ExpiresAt, UserSummary.From(user)));
    }

    private bool VerifyPassword(User? user, string password)
    {
        if (user is null)
        {
            // 帳號不存在也做一次相同成本的比對，讓回應時間和密碼錯誤時差不多，
            // 避免攻擊者從回應速度判斷 Email 是否註冊
            var dummyHash = s_dummyPasswordHash ??= passwordHasher.HashPassword(DummyUser, Guid.NewGuid().ToString());
            passwordHasher.VerifyHashedPassword(DummyUser, dummyHash, password);
            return false;
        }

        var result = passwordHasher.VerifyHashedPassword(user, user.PasswordHash, password);
        return result is PasswordVerificationResult.Success or PasswordVerificationResult.SuccessRehashNeeded;
    }
}
