using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace AdModelShop.Tests.Integration;

public class AuthApiTests(TestWebApplicationFactory factory) : IClassFixture<TestWebApplicationFactory>
{
    [Fact]
    public async Task Login_ValidCredentials_ReturnsTokenAndMaskedUser()
    {
        var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync("/api/auth/login", new { email = "vip@example.com", password = "Demo1234" });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await response.Content.ReadAsStringAsync();
        using var body = JsonDocument.Parse(json);
        Assert.False(string.IsNullOrEmpty(body.RootElement.GetProperty("accessToken").GetString()));
        var user = body.RootElement.GetProperty("user");
        Assert.Equal("王小明", user.GetProperty("name").GetString());
        Assert.Equal("v**@example.com", user.GetProperty("maskedEmail").GetString());
        Assert.Equal("VIP", user.GetProperty("memberTier").GetString());
        // 回應不能帶出內部欄位
        Assert.DoesNotContain("vip@example.com", json);
        Assert.DoesNotContain("passwordHash", json, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Login_WrongPasswordAndUnknownEmail_ReturnSameError()
    {
        var client = factory.CreateClient();

        var wrongPassword = await client.PostAsJsonAsync("/api/auth/login", new { email = "vip@example.com", password = "Wrong123" });
        var unknownEmail = await client.PostAsJsonAsync("/api/auth/login", new { email = "nobody@example.com", password = "Wrong123" });

        Assert.Equal(HttpStatusCode.Unauthorized, wrongPassword.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, unknownEmail.StatusCode);
        // traceId 每次都不同，比對其餘欄位
        var wrongPasswordProblem = await ReadProblemWithoutTraceId(wrongPassword);
        Assert.Equal(wrongPasswordProblem, await ReadProblemWithoutTraceId(unknownEmail));
        Assert.Contains("\"code\":\"INVALID_CREDENTIALS\"", wrongPasswordProblem);
    }

    [Fact]
    public async Task Login_InvalidFormat_ReturnsBadRequest()
    {
        var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync("/api/auth/login", new { email = "not-an-email", password = "123" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var errors = body.RootElement.GetProperty("errors");
        Assert.True(errors.TryGetProperty("Email", out _));
        Assert.True(errors.TryGetProperty("Password", out _));
    }

    [Fact]
    public async Task Login_AfterThreeFailures_RejectsEvenCorrectPassword()
    {
        // 鎖定狀態存在 Singleton 裡，用獨立的測試主機避免影響其他測試
        await using var isolatedFactory = new TestWebApplicationFactory();
        var client = isolatedFactory.CreateClient();

        for (var i = 0; i < 2; i++)
        {
            var failed = await client.PostAsJsonAsync("/api/auth/login", new { email = "member@example.com", password = "Wrong123" });
            Assert.Equal(HttpStatusCode.Unauthorized, failed.StatusCode);
        }
        var third = await client.PostAsJsonAsync("/api/auth/login", new { email = "member@example.com", password = "Wrong123" });
        var correct = await client.PostAsJsonAsync("/api/auth/login", new { email = "member@example.com", password = "Demo5678" });

        Assert.Equal(HttpStatusCode.TooManyRequests, third.StatusCode);
        Assert.Equal(HttpStatusCode.TooManyRequests, correct.StatusCode);
        Assert.Equal(TimeSpan.FromMinutes(15), correct.Headers.RetryAfter?.Delta);
        Assert.Contains("\"code\":\"LOGIN_LOCKED\"", await correct.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Me_WithTokenFromLogin_ReturnsCurrentUser()
    {
        var client = factory.CreateClient();
        var token = await LoginAndGetTokenAsync(client, "member@example.com", "Demo5678");

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var response = await client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal("陳小華", body.RootElement.GetProperty("name").GetString());
        Assert.Equal("REGULAR", body.RootElement.GetProperty("memberTier").GetString());
    }

    [Fact]
    public async Task Me_AfterTokenExpires_ReturnsUnauthorized()
    {
        // 會調整時間，用獨立的測試主機避免影響其他測試
        await using var isolatedFactory = new TestWebApplicationFactory();
        var client = isolatedFactory.CreateClient();
        var token = await LoginAndGetTokenAsync(client, "member@example.com", "Demo5678");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        isolatedFactory.Time.Advance(TimeSpan.FromMinutes(14));
        var beforeExpiry = await client.GetAsync("/api/auth/me");
        isolatedFactory.Time.Advance(TimeSpan.FromMinutes(2));
        var afterExpiry = await client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.OK, beforeExpiry.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, afterExpiry.StatusCode);
    }

    [Fact]
    public async Task Me_WithoutToken_ReturnsUnauthorized()
    {
        var client = factory.CreateClient();

        var response = await client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Me_WithTamperedToken_ReturnsUnauthorized()
    {
        var client = factory.CreateClient();
        var token = await LoginAndGetTokenAsync(client, "member@example.com", "Demo5678");

        // 改掉簽章的最後一個字元，簽章驗證必須失敗
        var tampered = token[..^1] + (token[^1] == 'A' ? 'B' : 'A');
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", tampered);
        var response = await client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    private static async Task<string> LoginAndGetTokenAsync(HttpClient client, string email, string password)
    {
        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password });
        response.EnsureSuccessStatusCode();
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return body.RootElement.GetProperty("accessToken").GetString()!;
    }

    private static async Task<string> ReadProblemWithoutTraceId(HttpResponseMessage response)
    {
        var problem = await response.Content.ReadFromJsonAsync<Dictionary<string, JsonElement>>();
        problem!.Remove("traceId");
        return JsonSerializer.Serialize(new SortedDictionary<string, JsonElement>(problem));
    }
}
