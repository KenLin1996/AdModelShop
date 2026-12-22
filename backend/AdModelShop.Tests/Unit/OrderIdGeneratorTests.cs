using AdModelShop.Api.Services;

namespace AdModelShop.Tests.Unit;

public class OrderIdGeneratorTests
{
    private readonly SequentialOrderIdGenerator _generator = new();

    [Fact]
    public void Next_FirstCall_UsesTaiwanDateAndSixDigitSequence()
    {
        Assert.Equal("20261222000001", _generator.Next(new DateTimeOffset(2026, 12, 22, 10, 0, 0, TimeSpan.FromHours(8))));
    }

    [Fact]
    public void Next_UtcTimeAfterTaiwanMidnight_UsesTaiwanDate()
    {
        // UTC 12/22 16:30 已經是台灣時間 12/23 00:30
        var id = _generator.Next(new DateTimeOffset(2026, 12, 22, 16, 30, 0, TimeSpan.Zero));

        Assert.StartsWith("20261223", id);
    }

    [Fact]
    public async Task Next_ConcurrentCalls_AreAllUnique()
    {
        var now = new DateTimeOffset(2026, 12, 22, 10, 0, 0, TimeSpan.FromHours(8));

        var ids = await Task.WhenAll(Enumerable.Range(0, 1000).Select(_ => Task.Run(() => _generator.Next(now))));

        Assert.Equal(1000, ids.Distinct().Count());
    }
}
