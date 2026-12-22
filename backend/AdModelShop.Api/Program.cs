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
    });
builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();
builder.Services.AddHealthChecks();

// 設定值不合法時讓程式在啟動就失敗，而不是等到使用者下單才出錯
builder.Services.AddOptions<ShopOptions>()
    .BindConfiguration(ShopOptions.SectionName)
    .ValidateDataAnnotations()
    .ValidateOnStart();

builder.Services.AddJwtAuthentication();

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
    new InMemoryUserRepository(SeedData.CreateUsers(sp.GetRequiredService<IPasswordHasher<User>>())));
builder.Services.AddSingleton<IProductRepository>(sp =>
    new InMemoryProductRepository(SeedData.CreateProducts(sp.GetRequiredService<IOptions<ShopOptions>>().Value)));
builder.Services.AddSingleton<IOrderRepository, InMemoryOrderRepository>();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    // OpenAPI 文件：/openapi/v1.json；Scalar 介面：/scalar
    app.MapOpenApi().AllowAnonymous();
    app.MapScalarApiReference().AllowAnonymous();
}

app.UseHttpsRedirection();

// 順序不能反：先辨識「你是誰」，才能判斷「你能不能做」
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// 健康檢查：Docker 與 CI 用來確認服務是否啟動
app.MapHealthChecks("/health").AllowAnonymous();

app.Run();
