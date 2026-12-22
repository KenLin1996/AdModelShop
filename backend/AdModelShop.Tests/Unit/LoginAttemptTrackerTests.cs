using AdModelShop.Api.Options;
using AdModelShop.Api.Services;
using Microsoft.Extensions.Time.Testing;

namespace AdModelShop.Tests.Unit;

public class LoginAttemptTrackerTests
{
    private const string Email = "vip@example.com";

    private readonly FakeTimeProvider _time = new(new DateTimeOffset(2026, 12, 22, 10, 0, 0, TimeSpan.Zero));
    private readonly InMemoryLoginAttemptTracker _tracker;

    public LoginAttemptTrackerTests()
    {
        var options = Microsoft.Extensions.Options.Options.Create(
            new LoginLockoutOptions { MaxFailedAttempts = 3, LockoutMinutes = 15 });
        _tracker = new InMemoryLoginAttemptTracker(options, _time);
    }

    [Fact]
    public void RecordFailure_BelowMaxAttempts_NotLocked()
    {
        _tracker.RecordFailure(Email);
        var status = _tracker.RecordFailure(Email);

        Assert.False(status.IsLocked);
        Assert.False(_tracker.GetStatus(Email).IsLocked);
    }

    [Fact]
    public void RecordFailure_ReachesMaxAttempts_LocksForLockoutDuration()
    {
        RecordFailures(3);

        var status = _tracker.GetStatus(Email);
        Assert.True(status.IsLocked);
        Assert.Equal(TimeSpan.FromMinutes(15), status.RetryAfter);
    }

    [Fact]
    public void GetStatus_AfterLockoutExpires_Unlocked()
    {
        RecordFailures(3);

        _time.Advance(TimeSpan.FromMinutes(15));

        Assert.False(_tracker.GetStatus(Email).IsLocked);
    }

    [Fact]
    public void RecordFailure_AfterLockoutExpires_StartsCountingAgain()
    {
        RecordFailures(3);
        _time.Advance(TimeSpan.FromMinutes(15));

        var status = _tracker.RecordFailure(Email);

        Assert.False(status.IsLocked);
    }

    [Fact]
    public void Reset_AfterFailures_ClearsCount()
    {
        RecordFailures(2);

        _tracker.Reset(Email);
        var status = _tracker.RecordFailure(Email);

        Assert.False(status.IsLocked);
    }

    [Fact]
    public void RecordFailure_OldFailuresBeyondLockoutDuration_AreNotCounted()
    {
        RecordFailures(2);
        _time.Advance(TimeSpan.FromMinutes(15));

        var status = _tracker.RecordFailure(Email);

        Assert.False(status.IsLocked);
    }

    [Fact]
    public void RecordFailure_EmailWithDifferentCase_CountsAsSameAccount()
    {
        _tracker.RecordFailure("VIP@example.com");
        _tracker.RecordFailure(" vip@EXAMPLE.com ");
        var status = _tracker.RecordFailure(Email);

        Assert.True(status.IsLocked);
    }

    [Fact]
    public async Task RecordFailure_ConcurrentFailures_CountsEveryAttempt()
    {
        var options = Microsoft.Extensions.Options.Options.Create(
            new LoginLockoutOptions { MaxFailedAttempts = 20, LockoutMinutes = 15 });
        var tracker = new InMemoryLoginAttemptTracker(options, _time);

        // 同時記錄 19 次失敗，如果有次數互相覆蓋，第 20 次就不會觸發鎖定
        await Task.WhenAll(Enumerable.Range(0, 19).Select(_ => Task.Run(() => tracker.RecordFailure(Email))));

        Assert.False(tracker.GetStatus(Email).IsLocked);
        Assert.True(tracker.RecordFailure(Email).IsLocked);
    }

    private void RecordFailures(int count)
    {
        for (var i = 0; i < count; i++)
        {
            _tracker.RecordFailure(Email);
        }
    }
}
