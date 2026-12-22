using System.ComponentModel.DataAnnotations;

namespace AdModelShop.Api.Options;

public sealed class ShopOptions
{
    public const string SectionName = "Shop";

    [Range(typeof(decimal), "0", "10000")]
    public decimal ShippingFee { get; set; } = 100m;

    [Range(typeof(decimal), "1", "1000000")]
    public decimal FreeShippingThreshold { get; set; } = 2000m;

    /// <summary>商品代號 → 開放購買時間。放在設定檔，示範時不用改程式就能調整開賣時間。</summary>
    public Dictionary<string, DateTimeOffset> SaleStartsAt { get; set; } = new(StringComparer.OrdinalIgnoreCase);
}
