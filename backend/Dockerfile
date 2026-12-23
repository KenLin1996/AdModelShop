# 多階段建置：第一階段用含 SDK 的大映像檔編譯，最後只把編譯結果放進只有執行環境的小映像檔
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# 先只複製專案檔並還原套件：程式碼改了但套件沒變時，這一層可以直接用快取，不用重新下載
COPY AdModelShop.Api/AdModelShop.Api.csproj AdModelShop.Api/
RUN dotnet restore AdModelShop.Api/AdModelShop.Api.csproj

COPY AdModelShop.Api/ AdModelShop.Api/
RUN dotnet publish AdModelShop.Api/AdModelShop.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .

# 不用 root 執行：官方映像檔內建 app 使用者，程式被攻破時權限較小
USER $APP_UID
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "AdModelShop.Api.dll"]
