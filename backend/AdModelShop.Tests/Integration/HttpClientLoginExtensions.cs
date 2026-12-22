using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace AdModelShop.Tests.Integration;

public static class HttpClientLoginExtensions
{
    public const string VipEmail = "vip@example.com";
    public const string VipPassword = "Demo1234";
    public const string MemberEmail = "member@example.com";
    public const string MemberPassword = "Demo5678";

    /// <summary>登入並讓之後的請求都帶上 token。</summary>
    public static async Task<HttpClient> LoginAsync(this HttpClient client, string email, string password)
    {
        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password });
        response.EnsureSuccessStatusCode();
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var token = body.RootElement.GetProperty("accessToken").GetString();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }
}
