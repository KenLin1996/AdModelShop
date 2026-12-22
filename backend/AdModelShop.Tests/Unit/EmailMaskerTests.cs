using AdModelShop.Api.Infrastructure;

namespace AdModelShop.Tests.Unit;

public class EmailMaskerTests
{
    [Theory]
    [InlineData("vip@example.com", "v**@example.com")]
    [InlineData("member@example.com", "m**@example.com")]
    [InlineData("a@example.com", "a**@example.com")]
    public void Mask_ValidEmail_KeepsFirstCharAndDomainWithFixedStars(string email, string expected)
    {
        Assert.Equal(expected, EmailMasker.Mask(email));
    }

    [Theory]
    [InlineData("not-an-email")]
    [InlineData("@example.com")]
    [InlineData("")]
    public void Mask_InvalidFormat_ReturnsFullyMasked(string email)
    {
        Assert.Equal("***", EmailMasker.Mask(email));
    }
}
