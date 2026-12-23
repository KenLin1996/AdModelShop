namespace AdModelShop.Api.Domain;

public enum OrderStatus
{
    PendingPayment,

    /// <summary>使用者在付款前取消；庫存與已購數量已加回。</summary>
    Cancelled,
}
