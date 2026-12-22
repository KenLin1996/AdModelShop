using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Options;

namespace AdModelShop.Tests.Integration;

public class ShopOptionsValidationTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
{
    [Fact]
    public void Startup_NegativeShippingFee_FailsValidation()
    {
        var invalidFactory = factory.WithWebHostBuilder(builder =>
            builder.UseSetting("Shop:ShippingFee", "-1"));

        var exception = Assert.Throws<OptionsValidationException>(() => invalidFactory.CreateClient());
        Assert.Contains("ShippingFee", exception.Message);
    }
}
