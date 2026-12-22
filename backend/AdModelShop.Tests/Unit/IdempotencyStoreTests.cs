using AdModelShop.Api.Infrastructure;

namespace AdModelShop.Tests.Unit;

public class IdempotencyStoreTests
{
    private readonly InMemoryIdempotencyStore<string> _store = new();
    private readonly Guid _userId = Guid.NewGuid();
    private readonly Guid _key = Guid.NewGuid();

    [Fact]
    public async Task GetOrExecuteAsync_SameKeyTwice_ExecutesOnceAndReturnsSameResult()
    {
        var executions = 0;
        Task<string> Operation() => Task.FromResult($"order-{Interlocked.Increment(ref executions)}");

        var first = await _store.GetOrExecuteAsync(_userId, _key, "P001:1", Operation);
        var second = await _store.GetOrExecuteAsync(_userId, _key, "P001:1", Operation);

        Assert.Equal(1, executions);
        Assert.Equal(first, second);
        Assert.Equal("order-1", Assert.IsType<IdempotencyResult<string>.Completed>(second).Value);
    }

    [Fact]
    public async Task GetOrExecuteAsync_ConcurrentSameKey_ExecutesOnce()
    {
        var executions = 0;
        async Task<string> SlowOperation()
        {
            Interlocked.Increment(ref executions);
            await Task.Delay(50);
            return "order-1";
        }

        var results = await Task.WhenAll(Enumerable.Range(0, 50).Select(_ =>
            Task.Run(() => _store.GetOrExecuteAsync(_userId, _key, "P001:1", SlowOperation))));

        Assert.Equal(1, executions);
        Assert.All(results, result => Assert.Equal("order-1", Assert.IsType<IdempotencyResult<string>.Completed>(result).Value));
    }

    [Fact]
    public async Task GetOrExecuteAsync_SameKeyDifferentRequest_ReturnsKeyReused()
    {
        await _store.GetOrExecuteAsync(_userId, _key, "P001:1", () => Task.FromResult("order-1"));

        var result = await _store.GetOrExecuteAsync(_userId, _key, "P001:2", () => Task.FromResult("order-2"));

        Assert.IsType<IdempotencyResult<string>.KeyReused>(result);
    }

    [Fact]
    public async Task GetOrExecuteAsync_SameKeyDifferentUser_ExecutesSeparately()
    {
        await _store.GetOrExecuteAsync(_userId, _key, "P001:1", () => Task.FromResult("order-1"));

        var result = await _store.GetOrExecuteAsync(Guid.NewGuid(), _key, "P001:1", () => Task.FromResult("order-2"));

        Assert.Equal("order-2", Assert.IsType<IdempotencyResult<string>.Completed>(result).Value);
    }

    [Fact]
    public async Task GetOrExecuteAsync_OperationThrows_AllowsRetryWithSameKey()
    {
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _store.GetOrExecuteAsync(_userId, _key, "P001:1", () => throw new InvalidOperationException("暫時性錯誤")));

        var retry = await _store.GetOrExecuteAsync(_userId, _key, "P001:1", () => Task.FromResult("order-1"));

        Assert.Equal("order-1", Assert.IsType<IdempotencyResult<string>.Completed>(retry).Value);
    }
}
