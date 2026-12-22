using Microsoft.Extensions.Options;

namespace AdModelShop.Tests.Integration;

public class JwtOptionsValidationTests(TestWebApplicationFactory factory)
    : IClassFixture<TestWebApplicationFactory>
{
    [Fact]
    public void Startup_MissingSigningKey_FailsValidation()
    {
        var invalidFactory = factory.WithWebHostBuilder(builder =>
            builder.UseSetting("Jwt:SigningKey", ""));

        var exception = Assert.Throws<OptionsValidationException>(() => invalidFactory.CreateClient());
        Assert.Contains("Jwt:SigningKey", exception.Message);
    }

    [Fact]
    public void Startup_ShortSigningKey_FailsValidation()
    {
        var invalidFactory = factory.WithWebHostBuilder(builder =>
            builder.UseSetting("Jwt:SigningKey", "too-short"));

        var exception = Assert.Throws<OptionsValidationException>(() => invalidFactory.CreateClient());
        Assert.Contains("32", exception.Message);
    }
}
