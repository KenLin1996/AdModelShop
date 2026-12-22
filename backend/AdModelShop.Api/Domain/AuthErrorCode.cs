namespace AdModelShop.Api.Domain;

/// <summary>
/// 登入的錯誤代碼。API 回應時序列化為大寫底線格式，例如 <c>INVALID_CREDENTIALS</c>。
/// </summary>
public enum AuthErrorCode
{
    // 帳號不存在與密碼錯誤共用同一個代碼，不讓攻擊者分辨帳號是否註冊
    InvalidCredentials,
    LoginLocked,
}
