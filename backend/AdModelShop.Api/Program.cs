using System.Text.Json;
using System.Text.Json.Serialization;
using AdModelShop.Api.Domain;
using AdModelShop.Api.Infrastructure;
using AdModelShop.Api.Options;
using AdModelShop.Api.Repositories;
using AdModelShop.Api.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        // enum 以大寫底線字串輸出（例：SOLD_OUT），前端不用記數字代表什麼
        options.JsonSerializerOptions.Converters.Add(
            new JsonStringEnumConverter(JsonNamingPolicy.SnakeCaseUpper));
        // JSON 格式錯誤時不回傳解析器的內部訊息，只說明哪個欄位有問題
        options.AllowInputFormatterExceptionMessages = false;
    });
builder.Services.AddProblemDetails(options =>
{
    options.CustomizeProblemDetails = context =>
    {
        // 格式驗證失敗的預設標題是英文，統一改成中文；各欄位的錯誤訊息由 DTO 的 ErrorMessage 提供
        if (context.ProblemDetails is HttpValidationProblemDetails)
        {
            context.ProblemDetails.Title = "輸入資料格式不正確";
        }
    };
});
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddOpenApi();
builder.Services.AddHealthChecks();

// 設定值不合法時讓程式在啟動就失敗，而不是等到使用者下單才出錯
builder.Services.AddOptions<ShopOptions>()
    .BindConfiguration(ShopOptions.SectionName)
    .ValidateDataAnnotations()
    .ValidateOnStart();

builder.Services.AddCorsAllowlist();
builder.Services.AddJwtAuthentication();
builder.Services.AddCreateOrderRateLimiting();

builder.Services.AddOptions<LoginLockoutOptions>()
    .BindConfiguration(LoginLockoutOptions.SectionName)
    .ValidateDataAnnotations()
    .ValidateOnStart();
// 失敗次數要跨請求保存，所以是 Singleton
builder.Services.AddSingleton<ILoginAttemptTracker, InMemoryLoginAttemptTracker>();
builder.Services.AddScoped<IAuthService, AuthService>();

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<IPasswordHasher<User>, PasswordHasher<User>>();

// 記憶體資料要在整個程式期間共用同一份，所以註冊為 Singleton
builder.Services.AddSingleton<IUserRepository>(sp =>
{
    var passwordHasher = sp.GetRequiredService<IPasswordHasher<User>>();
    var users = SeedData.CreateUsers(passwordHasher);
    // 壓測帳號的密碼公開在 loadtest/README.md，只在 LoadTest 環境建立，正式環境不會有這批帳號
    if (sp.GetRequiredService<IHostEnvironment>().IsEnvironment("LoadTest"))
    {
        users = users.Concat(SeedData.CreateLoadTestUsers(passwordHasher));
    }

    return new InMemoryUserRepository(users);
});
builder.Services.AddSingleton<IProductRepository>(sp =>
    new InMemoryProductRepository(SeedData.CreateProducts(sp.GetRequiredService<IOptions<ShopOptions>>().Value)));
builder.Services.AddSingleton<IOrderRepository, InMemoryOrderRepository>();
// 已購數量與庫存要跨請求共用，並由同一個執行個體的鎖保護，所以是 Singleton
builder.Services.AddSingleton<IStockService, InMemoryStockService>();
builder.Services.AddSingleton<IOrderIdGenerator, SequentialOrderIdGenerator>();
builder.Services.AddSingleton(typeof(IIdempotencyStore<>), typeof(InMemoryIdempotencyStore<>));
builder.Services.AddScoped<ProductService>();
builder.Services.AddScoped<OrderService>();

var app = builder.Build();

// 放在最前面：包含例外處理產生的錯誤回應在內，所有回應都帶安全性標頭
app.UseSecurityHeaders();

// 後面任何一個環節丟出的例外都會被接住
app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    // OpenAPI 文件：/openapi/v1.json；Scalar 介面：/scalar
    app.MapOpenApi().AllowAnonymous();
    app.MapScalarApiReference().AllowAnonymous();
}
else
{
    // HSTS：告訴瀏覽器之後一律用 HTTPS 連線。開發環境不加，避免本機的 localhost 被瀏覽器記住只能走 HTTPS
    app.UseHsts();
}

app.UseHttpsRedirection();

// 放在驗證之前：瀏覽器跨來源呼叫前送出的預檢請求（OPTIONS）不會帶 token，要先由 CORS 回應
app.UseCors();

// 順序不能反：先辨識「你是誰」，才能判斷「你能不能做」
app.UseAuthentication();
app.UseAuthorization();
// 放在驗證之後：要先知道是哪位使用者，才能依使用者計算次數；未登入的請求在授權就先被擋下
app.UseRateLimiter();

app.MapControllers();

// 健康檢查：Docker 與 CI 用來確認服務是否啟動
app.MapHealthChecks("/health").AllowAnonymous();

app.Run();
