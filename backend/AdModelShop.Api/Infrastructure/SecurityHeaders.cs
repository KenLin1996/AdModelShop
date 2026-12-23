namespace AdModelShop.Api.Infrastructure;

/// <summary>
/// 依 OWASP REST Security Cheat Sheet 為每個回應加上安全性標頭。
/// 這是 JSON API，不需要被嵌入其他網頁，也不應該被瀏覽器或代理伺服器快取（回應含訂單等個人資料）。
/// </summary>
public static class SecurityHeaders
{
    public static IApplicationBuilder UseSecurityHeaders(this IApplicationBuilder app) =>
        app.Use((context, next) =>
        {
            // 在回應真正送出前才加：例外處理會清空已設定的標頭再寫入錯誤回應，
            // 若在這裡直接設定，500 錯誤的回應就會少了這些標頭
            context.Response.OnStarting(() =>
            {
                var headers = context.Response.Headers;
                // 禁止瀏覽器猜測內容類型，避免 JSON 被當成 HTML 或程式執行
                headers.XContentTypeOptions = "nosniff";
                // 禁止被嵌入 iframe，防止點擊劫持；X-Frame-Options 給舊瀏覽器，frame-ancestors 是新標準
                headers.XFrameOptions = "DENY";
                headers.ContentSecurityPolicy = "frame-ancestors 'none'";
                // 從這裡連到其他網站時不帶網址，避免網址中的資訊外流
                headers["Referrer-Policy"] = "no-referrer";
                // 個人資料不留在瀏覽器或中間的快取裡
                headers.CacheControl = "no-store";
                return Task.CompletedTask;
            });
            return next(context);
        });
}
