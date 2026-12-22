using AdModelShop.Api.Domain;
using AdModelShop.Api.Options;
using AdModelShop.Api.Repositories;
using AdModelShop.Api.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Time.Testing;

namespace AdModelShop.Tests.Unit;

public class AuthServiceTests
{
    private readonly CountingPasswordHasher _hasher = new();
    private readonly AuthService _service;

    public AuthServiceTests()
    {
        var time = new FakeTimeProvider(new DateTimeOffset(2026, 12, 22, 10, 0, 0, TimeSpan.Zero));
        var users = new InMemoryUserRepository(SeedData.CreateUsers(new PasswordHasher<User>()));
        var tracker = new InMemoryLoginAttemptTracker(
            Microsoft.Extensions.Options.Options.Create(new LoginLockoutOptions()), time);
        var tokens = new JwtTokenService(
            Microsoft.Extensions.Options.Options.Create(new JwtOptions
            {
                Issuer = "test-issuer", Audience = "test-audience", SigningKey = "unit-test-signing-key-0123456789abcdef",
            }),
            time);

        _service = new AuthService(users, _hasher, tracker, tokens, NullLogger<AuthService>.Instance);
    }

    [Fact]
    public async Task LoginAsync_UnknownEmail_StillVerifiesPassword()
    {
        // 帳號不存在也必須做一次雜湊比對，否則回應時間會洩漏帳號是否存在
        var result = await _service.LoginAsync("nobody@example.com", "Wrong123");

        Assert.IsType<LoginResult.InvalidCredentials>(result);
        Assert.Equal(1, _hasher.VerifyCount);
    }

    [Fact]
    public async Task LoginAsync_WhileLockedOut_SkipsPasswordVerification()
    {
        for (var i = 0; i < 3; i++)
        {
            await _service.LoginAsync("member@example.com", "Wrong123");
        }
        var verifyCountBeforeLocked = _hasher.VerifyCount;

        var result = await _service.LoginAsync("member@example.com", "Demo5678");

        Assert.IsType<LoginResult.LockedOut>(result);
        Assert.Equal(verifyCountBeforeLocked, _hasher.VerifyCount);
    }

    private sealed class CountingPasswordHasher : IPasswordHasher<User>
    {
        private readonly PasswordHasher<User> _inner = new();
        private int _verifyCount;

        public int VerifyCount => _verifyCount;

        public string HashPassword(User user, string password) => _inner.HashPassword(user, password);

        public PasswordVerificationResult VerifyHashedPassword(User user, string hashedPassword, string providedPassword)
        {
            Interlocked.Increment(ref _verifyCount);
            return _inner.VerifyHashedPassword(user, hashedPassword, providedPassword);
        }
    }
}
