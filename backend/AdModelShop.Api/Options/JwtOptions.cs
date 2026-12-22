using System.ComponentModel.DataAnnotations;

namespace AdModelShop.Api.Options;

public sealed class JwtOptions
{
    public const string SectionName = "Jwt";

    [Required]
    public string Issuer { get; set; } = "";

    [Required]
    public string Audience { get; set; } = "";

    // 密鑰不放在 appsettings：本機用 dotnet user-secrets，部署時用環境變數 Jwt__SigningKey。
    // HMAC-SHA256 需要至少 256 bits，所以限制至少 32 字元。
    [Required(ErrorMessage = "未設定 Jwt:SigningKey，請用 dotnet user-secrets 或環境變數 Jwt__SigningKey 設定")]
    [MinLength(32, ErrorMessage = "Jwt:SigningKey 至少需要 32 字元")]
    public string SigningKey { get; set; } = "";

    // 有效期短，token 外洩時能被利用的時間也短
    [Range(1, 60)]
    public int AccessTokenMinutes { get; set; } = 15;
}
