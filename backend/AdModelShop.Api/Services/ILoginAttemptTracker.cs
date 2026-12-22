namespace AdModelShop.Api.Services;

public interface ILoginAttemptTracker
{
    LockoutStatus GetStatus(string email);

    /// <summary>記錄一次失敗，回傳記錄後的狀態（第 N 次失敗時可能剛好被鎖定）。</summary>
    LockoutStatus RecordFailure(string email);

    void Reset(string email);
}

public sealed record LockoutStatus(bool IsLocked, TimeSpan RetryAfter)
{
    public static LockoutStatus NotLocked { get; } = new(false, TimeSpan.Zero);
}
