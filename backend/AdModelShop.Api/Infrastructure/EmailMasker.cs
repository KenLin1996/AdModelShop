namespace AdModelShop.Api.Infrastructure;

public static class EmailMasker
{
    /// <summary>
    /// 只保留帳號第一個字與網域，例：vip@example.com → v**@example.com。
    /// 星號固定兩個，避免從遮蔽結果推測帳號長度。
    /// </summary>
    public static string Mask(string email)
    {
        var atIndex = email.IndexOf('@');
        if (atIndex <= 0)
        {
            return "***";
        }

        return $"{email[0]}**{email[atIndex..]}";
    }
}
