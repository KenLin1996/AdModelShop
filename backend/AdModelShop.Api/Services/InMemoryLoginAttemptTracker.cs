using System.Collections.Concurrent;
using AdModelShop.Api.Options;
using Microsoft.Extensions.Options;

namespace AdModelShop.Api.Services;

/// <summary>
/// 以 Email 為單位記錄登入失敗次數。不論帳號是否存在都會記錄，
/// 否則「存在的帳號會被鎖、不存在的不會」，攻擊者就能藉此判斷帳號是否註冊。
/// </summary>
public sealed class InMemoryLoginAttemptTracker(IOptions<LoginLockoutOptions> options, TimeProvider timeProvider)
    : ILoginAttemptTracker
{
    private readonly LoginLockoutOptions _options = options.Value;
    private readonly ConcurrentDictionary<string, AttemptState> _states = new();

    public LockoutStatus GetStatus(string email)
    {
        var now = timeProvider.GetUtcNow();
        return _states.TryGetValue(Normalize(email), out var state) ? ToStatus(state, now) : LockoutStatus.NotLocked;
    }

    public LockoutStatus RecordFailure(string email)
    {
        var now = timeProvider.GetUtcNow();

        // AddOrUpdate 保證同一個 Email 同時失敗多次時，次數不會因為互相覆蓋而少算
        var state = _states.AddOrUpdate(
            Normalize(email),
            _ => Next(AttemptState.Empty, now),
            (_, current) => Next(current, now));

        return ToStatus(state, now);
    }

    public void Reset(string email) => _states.TryRemove(Normalize(email), out _);

    private AttemptState Next(AttemptState current, DateTimeOffset now)
    {
        // 鎖定已過期，或上次失敗已超過鎖定時間，就重新計算，避免幾個月前的失敗累積起來
        var expired = current.LockedUntil is { } lockedUntil
            ? now >= lockedUntil
            : current.LastFailureAt is { } last && now - last >= _options.LockoutDuration;
        var failures = (expired ? 0 : current.Failures) + 1;

        var lockedUntilNext = failures >= _options.MaxFailedAttempts ? now + _options.LockoutDuration : (DateTimeOffset?)null;
        return new AttemptState(failures, now, lockedUntilNext);
    }

    private static LockoutStatus ToStatus(AttemptState state, DateTimeOffset now) =>
        state.LockedUntil is { } lockedUntil && now < lockedUntil
            ? new LockoutStatus(true, lockedUntil - now)
            : LockoutStatus.NotLocked;

    private static string Normalize(string email) => email.Trim().ToLowerInvariant();

    // 不可變的紀錄：AddOrUpdate 可能重試更新函式，用新物件取代舊物件才不會改壞狀態
    private sealed record AttemptState(int Failures, DateTimeOffset? LastFailureAt, DateTimeOffset? LockedUntil)
    {
        public static AttemptState Empty { get; } = new(0, null, null);
    }
}
