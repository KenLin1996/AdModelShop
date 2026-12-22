using System.Collections.Concurrent;

namespace AdModelShop.Api.Infrastructure;

public interface IIdempotencyStore<TResult>
{
    /// <summary>
    /// 同一位使用者、同一個 key 只會執行一次 <paramref name="operation"/>；
    /// 之後（包含同時進來的）請求都拿到同一個結果。
    /// </summary>
    Task<IdempotencyResult<TResult>> GetOrExecuteAsync(
        Guid userId, Guid key, string requestFingerprint, Func<Task<TResult>> operation);
}

public abstract record IdempotencyResult<TResult>
{
    private IdempotencyResult() { }

    public sealed record Completed(TResult Value) : IdempotencyResult<TResult>;

    /// <summary>同一個 key 先前搭配的是不同的請求內容。</summary>
    public sealed record KeyReused : IdempotencyResult<TResult>;
}

/// <summary>
/// 單機記憶體版本。已知限制：紀錄不會過期，正式環境改用 Redis 的 SET NX 搭配過期時間。
/// </summary>
public sealed class InMemoryIdempotencyStore<TResult> : IIdempotencyStore<TResult>
{
    private readonly ConcurrentDictionary<EntryKey, Entry> _entries = new();

    public async Task<IdempotencyResult<TResult>> GetOrExecuteAsync(
        Guid userId, Guid key, string requestFingerprint, Func<Task<TResult>> operation)
    {
        var entryKey = new EntryKey(userId, key);

        // GetOrAdd 同時被呼叫時可能建立多個 Entry，但只有存進字典的那一個會被回傳；
        // Lazy 讓 operation 只在第一次讀取 Value 時執行一次，其他請求 await 同一個 Task
        var entry = _entries.GetOrAdd(entryKey, _ => new Entry(
            requestFingerprint,
            new Lazy<Task<TResult>>(operation, LazyThreadSafetyMode.ExecutionAndPublication)));

        if (entry.RequestFingerprint != requestFingerprint)
        {
            return new IdempotencyResult<TResult>.KeyReused();
        }

        try
        {
            return new IdempotencyResult<TResult>.Completed(await entry.Result.Value);
        }
        catch
        {
            // 系統錯誤可能只是暫時的，移除紀錄讓使用者能用同一個 key 重試；
            // 只移除「這一筆」，避免誤刪別人剛放進去的新紀錄
            _entries.TryRemove(KeyValuePair.Create(entryKey, entry));
            throw;
        }
    }

    private readonly record struct EntryKey(Guid UserId, Guid Key);

    private sealed record Entry(string RequestFingerprint, Lazy<Task<TResult>> Result);
}
