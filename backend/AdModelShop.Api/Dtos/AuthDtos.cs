using System.ComponentModel.DataAnnotations;
using AdModelShop.Api.Domain;
using AdModelShop.Api.Infrastructure;

namespace AdModelShop.Api.Dtos;

public sealed record LoginRequest
{
    [Required(ErrorMessage = "請輸入 Email")]
    [EmailAddress(ErrorMessage = "Email 格式不正確")]
    [MaxLength(254)]
    public string Email { get; init; } = "";

    // 與前端相同的密碼規則；格式不符一定不是正確密碼，先擋下可省去雜湊比對
    [Required(ErrorMessage = "請輸入密碼")]
    [RegularExpression(@"^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{6,16}$", ErrorMessage = "密碼須為 6～16 碼英數混合")]
    public string Password { get; init; } = "";
}

public sealed record LoginResponse(string AccessToken, DateTimeOffset ExpiresAt, UserSummary User);

/// <summary>回傳給前端的會員資料，只包含畫面需要的欄位；Email 已遮蔽。</summary>
public sealed record UserSummary(string Name, string MaskedEmail, MemberTier MemberTier)
{
    public static UserSummary From(User user) => new(user.Name, EmailMasker.Mask(user.Email), user.Tier);
}
