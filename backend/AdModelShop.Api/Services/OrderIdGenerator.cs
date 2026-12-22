namespace AdModelShop.Api.Services;

public interface IOrderIdGenerator
{
    string Next(DateTimeOffset now);
}

/// <summary>
/// 訂單編號：台灣日期 yyyyMMdd ＋ 6 位流水號，例如 20261222000001。
/// 簡化：流水號不會每天歸零；換成資料庫後改用序列（sequence）或自動遞增欄位。
/// </summary>
public sealed class SequentialOrderIdGenerator : IOrderIdGenerator
{
    private static readonly TimeSpan TaiwanOffset = TimeSpan.FromHours(8);

    private long _sequence;

    public string Next(DateTimeOffset now)
    {
        // _sequence++ 是「讀取 → 加一 → 寫回」三個步驟，同時下單會拿到重複編號；Interlocked 讓它一次完成
        var sequence = Interlocked.Increment(ref _sequence);
        return $"{now.ToOffset(TaiwanOffset):yyyyMMdd}{sequence:D6}";
    }
}
