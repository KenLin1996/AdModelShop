using AdModelShop.Api.Domain;
using AdModelShop.Api.Options;
using AdModelShop.Api.Repositories;
using Microsoft.AspNetCore.Identity;

namespace AdModelShop.Tests.Unit;

public class SeedDataTests
{
    [Theory]
    [InlineData("vip@example.com", "Demo1234")]
    [InlineData("member@example.com", "Demo5678")]
    public void CreateUsers_DemoPasswords_AreHashedAndVerifiable(string email, string password)
    {
        var hasher = new PasswordHasher<User>();
        var user = SeedData.CreateUsers(hasher).Single(u => u.Email == email);

        Assert.NotEqual(password, user.PasswordHash);
        Assert.Equal(PasswordVerificationResult.Success, hasher.VerifyHashedPassword(user, user.PasswordHash, password));
    }

    [Fact]
    public void CreateProducts_SaleStartsAtFromOptions_AppliedToMatchingProduct()
    {
        var startsAt = new DateTimeOffset(2027, 1, 1, 10, 0, 0, TimeSpan.FromHours(8));
        var options = new ShopOptions { SaleStartsAt = { ["P004"] = startsAt } };

        var products = SeedData.CreateProducts(options).ToDictionary(p => p.Code);

        Assert.Equal(startsAt, products["P004"].SaleStartsAt);
        Assert.Null(products["P001"].SaleStartsAt);
    }
}
