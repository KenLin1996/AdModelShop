using AdModelShop.Api.Domain;
using AdModelShop.Api.Options;
using Microsoft.AspNetCore.Identity;

namespace AdModelShop.Api.Repositories;

/// <summary>
/// 示範資料。帳號密碼刻意公開在 README，只用於作品展示。
/// </summary>
public static class SeedData
{
    public static IEnumerable<User> CreateUsers(IPasswordHasher<User> passwordHasher)
    {
        yield return CreateUser(passwordHasher,
            Guid.Parse("8f6d3c2a-1b4e-4f7a-9c5d-2e8b1a6f4c01"), "vip@example.com", "王小明", MemberTier.Vip, "Demo1234");
        yield return CreateUser(passwordHasher,
            Guid.Parse("8f6d3c2a-1b4e-4f7a-9c5d-2e8b1a6f4c02"), "member@example.com", "陳小華", MemberTier.Regular, "Demo5678");
    }

    // 商品名稱為暫定，之後依實際照片調整
    public static IEnumerable<Product> CreateProducts(ShopOptions options)
    {
        DateTimeOffset? StartsAt(string code) =>
            options.SaleStartsAt.TryGetValue(code, out var startsAt) ? startsAt : null;

        yield return new Product
        {
            Code = "P001", Name = "1/35 二戰德軍 虎式戰車", Category = ProductCategory.Tank, Scale = "1/35",
            Price = 1200m, Stock = 300, PurchaseLimit = 3, VipOnly = false, ImageUrl = "/images/p001.webp",
            SaleStartsAt = StartsAt("P001"),
        };
        yield return new Product
        {
            Code = "P002", Name = "1/72 二戰日本 零式艦上戰鬥機", Category = ProductCategory.Fighter, Scale = "1/72",
            Price = 980m, Stock = 200, PurchaseLimit = 3, VipOnly = false, ImageUrl = "/images/p002.webp",
            SaleStartsAt = StartsAt("P002"),
        };
        yield return new Product
        {
            Code = "P003", Name = "1/700 二戰日本 大和號戰艦（限定版）", Category = ProductCategory.Battleship, Scale = "1/700",
            Price = 2800m, Stock = 100, PurchaseLimit = 1, VipOnly = true, ImageUrl = "/images/p003.webp",
            SaleStartsAt = StartsAt("P003"),
        };
        yield return new Product
        {
            Code = "P004", Name = "1/35 二戰美軍 雪曼戰車（再販）", Category = ProductCategory.Tank, Scale = "1/35",
            Price = 1500m, Stock = 200, PurchaseLimit = 2, VipOnly = false, ImageUrl = "/images/p004.webp",
            SaleStartsAt = StartsAt("P004"),
        };
        yield return new Product
        {
            Code = "P005", Name = "1/48 二戰英軍 颶風式戰鬥機", Category = ProductCategory.Fighter, Scale = "1/48",
            Price = 1100m, Stock = 0, PurchaseLimit = 3, VipOnly = false, ImageUrl = "/images/p005.webp",
            SaleStartsAt = StartsAt("P005"),
        };
        // VIP 限定又尚未開賣（會員先行預購），示範一般會員優先看到「VIP 限定」而不是開賣時間
        yield return new Product
        {
            Code = "P006", Name = "1/350 二戰德國 俾斯麥號戰艦（會員先行版）", Category = ProductCategory.Battleship, Scale = "1/350",
            Price = 3600m, Stock = 80, PurchaseLimit = 1, VipOnly = true, ImageUrl = "/images/p006.webp",
            SaleStartsAt = StartsAt("P006"),
        };
    }

    private static User CreateUser(
        IPasswordHasher<User> passwordHasher, Guid id, string email, string name, MemberTier tier, string password)
    {
        var user = new User { Id = id, Email = email, Name = name, Tier = tier, PasswordHash = string.Empty };
        return user with { PasswordHash = passwordHasher.HashPassword(user, password) };
    }
}
