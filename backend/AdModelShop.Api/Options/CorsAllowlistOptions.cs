namespace AdModelShop.Api.Options;

/// <summary>
/// 允許跨來源呼叫 API 的前端網址。預設是空的：前後端同源部署（開發用 proxy、部署用 nginx），不需要 CORS。
/// 前端改放其他網域（例如 CDN）時，才在設定檔或環境變數加入該網域。
/// </summary>
public sealed class CorsAllowlistOptions
{
    public const string SectionName = "Cors";

    /// <summary>完整來源，例如 https://shop.example.com（不能是 *、不能帶路徑或結尾斜線）。</summary>
    public string[] AllowedOrigins { get; set; } = [];
}
