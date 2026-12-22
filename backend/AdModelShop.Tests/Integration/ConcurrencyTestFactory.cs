using System.Net.Http.Headers;
using AdModelShop.Api.Domain;
using AdModelShop.Api.Repositories;
using AdModelShop.Api.Services;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace AdModelShop.Tests.Integration;

/// <summary>
/// 併發測試用的測試主機：除了示範帳號，再加入 200 位 VIP 測試會員。
/// 每個測試建立自己的主機，庫存與訂單都從初始狀態開始。
/// </summary>
public sealed class ConcurrencyTestFactory : TestWebApplicationFactory
{
    public IReadOnlyList<User> TestVipUsers { get; } = Enumerable.Range(1, 200)
        .Select(i => new User
        {
            Id = Guid.NewGuid(),
            Email = $"vip{i:D3}@test.example.com",
            Name = $"測試會員{i:D3}",
            // 這些帳號不走登入 API，token 直接簽發，所以不需要真的密碼雜湊
            PasswordHash = "not-used",
            Tier = MemberTier.Vip,
        })
        .ToList();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureTestServices(services => services.Replace(ServiceDescriptor.Singleton<IUserRepository>(sp =>
            new InMemoryUserRepository(
                SeedData.CreateUsers(sp.GetRequiredService<IPasswordHasher<User>>()).Concat(TestVipUsers)))));
    }

    /// <summary>
    /// 直接簽發 token，不經過登入 API：200 次密碼雜湊比對約需 8 秒，而這裡要測的是下單不是登入。
    /// </summary>
    public AuthenticationHeaderValue CreateAuthorization(User user)
    {
        var token = Services.GetRequiredService<ITokenService>().CreateAccessToken(user);
        return new AuthenticationHeaderValue("Bearer", token.Value);
    }
}
