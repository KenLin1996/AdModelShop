# AD 的模型選物店

[![CI](https://github.com/KenLin1996/AdModelShop/actions/workflows/ci.yml/badge.svg)](https://github.com/KenLin1996/AdModelShop/actions/workflows/ci.yml)

限量軍事模型的搶購網站：會員登入後瀏覽商品、選擇數量、確認訂單並成立訂單。
情境設定為「限定版開賣、庫存有限、大量會員同時搶購」，重點放在**高併發下的資料正確性**：
不超賣、不超過每人限購、同一筆訂單不會因為重複送出而建立兩次。

> 本網站為作品集展示用途，並非真實商店，所有商品與訂單皆為模擬資料。

- 前端：Angular 22（Standalone 元件、Signals、Reactive Forms、Vitest）
- 後端：ASP.NET Core Web API（.NET 10）
- 資料：記憶體模擬資料存取；資料庫設計寫在[設計決策文件](docs/設計決策.md#7-資料庫設計)
- 部署：Docker Compose（nginx 提供前端並轉發 API）

設計理念：**前端減少不必要的請求，後端保證資料正確**。每個技術決策的候選方案與取捨，請見 [docs/設計決策.md](docs/設計決策.md)。

## 目錄

1. [快速啟動](#1-快速啟動)
2. [示範帳號與操作情境](#2-示範帳號與操作情境)
3. [功能對照題目需求](#3-功能對照題目需求)
4. [架構](#4-架構)
5. [API 一覽](#5-api-一覽)
6. [高併發處理](#6-高併發處理)
7. [資安防護](#7-資安防護)
8. [未實作的部分與預計做法](#8-未實作的部分與預計做法)
9. [圖片來源](#9-圖片來源)

---

## 1. 快速啟動

有兩種啟動方式，**只想看網站運作，建議用 Docker**：

| | 方法一：Docker（建議） | 方法二：本機分別啟動 |
|---|---|---|
| 需要安裝 | Docker Desktop | .NET 10 SDK、Node.js 22 |
| 指令 | 一行 | 前後端各開一個終端機 |
| 網址 | <http://localhost:8080> | <http://localhost:4200> |
| 適合 | 快速看成果 | 修改程式、查看 API 文件 |

以下指令都從**專案根目錄**（`AdModelShop/`）開始執行。

### 方法一：Docker（建議）

**事前準備**：安裝並**開啟** [Docker Desktop](https://www.docker.com/products/docker-desktop/)。可用以下指令確認：

```bash
docker compose version
```

**步驟 1：下載程式碼**

```bash
git clone https://github.com/KenLin1996/AdModelShop.git
cd AdModelShop
```

**步驟 2：建置並啟動**

```bash
docker compose up --build
```

第一次執行需要下載映像檔並建置，約需數分鐘。終端機出現 `Application started` 就代表啟動完成。

**步驟 3：開啟網站**

瀏覽器開啟 <http://localhost:8080>，用[示範帳號](#2-示範帳號與操作情境)登入。

**停止**：在終端機按 `Ctrl + C`，再執行：

```bash
docker compose down
```

> `docker-compose.yml` 裡的 JWT 簽章密鑰**僅供示範**，讓 clone 下來就能啟動；正式環境必須改由祕密管理服務提供。

### 方法二：本機分別啟動前後端

**事前準備**：安裝以下工具，並用指令確認版本。

| 工具 | 下載 | 確認指令 | 應顯示 |
|---|---|---|---|
| .NET 10 SDK | [下載](https://dotnet.microsoft.com/download/dotnet/10.0) | `dotnet --version` | `10.` 開頭 |
| Node.js 22 | [下載](https://nodejs.org/) | `node --version` | `v22.` 開頭 |

**步驟 1：啟動後端**（第一個終端機）

JWT 簽章密鑰不放在 repo 裡，**第一次啟動前**要先用 user-secrets 設定一組隨機密鑰（只需設定一次）：

```bash
cd backend
dotnet user-secrets set "Jwt:SigningKey" "$(openssl rand -base64 48)" --project AdModelShop.Api
```

> Windows 請在 Git Bash（安裝 Git 時會一併安裝）執行這行，PowerShell 與命令提示字元沒有 `openssl`。

接著啟動後端：

```bash
dotnet run --project AdModelShop.Api
```

出現 `Now listening on: http://localhost:5080` 就代表啟動完成。這個終端機保持開著。

**步驟 2：啟動前端**（另開第二個終端機，從專案根目錄開始）

```bash
cd frontend
npm ci
npm start
```

`npm ci` 只需要第一次執行（安裝套件）。出現 `Local:   http://localhost:4200/` 就代表啟動完成。

**步驟 3：開啟網站**

瀏覽器開啟 <http://localhost:4200>，用[示範帳號](#2-示範帳號與操作情境)登入。前端開發伺服器會把 `/api` 的請求轉給後端。

API 文件（只在本機開發環境提供）：<http://localhost:5080/scalar>

**停止**：在兩個終端機各按 `Ctrl + C`。

### 常見問題

| 狀況 | 原因與解決方式 |
|---|---|
| `docker compose` 顯示無法連線到 Docker | Docker Desktop 沒有開啟，開啟後再執行一次 |
| 顯示 8080 連接埠已被使用 | 把 `docker-compose.yml` 中的 `"8080:80"` 改成 `"8081:80"`，改開 <http://localhost:8081> |
| 後端無法啟動，訊息提到 `未設定 Jwt:SigningKey` | 還沒完成方法二步驟 1 的密鑰設定 |
| 前端畫面顯示錯誤、無法登入 | 後端沒有在執行，確認第一個終端機的後端仍在運作 |

### 執行測試

| 範圍 | 指令（從專案根目錄） |
|---|---|
| 後端全部測試 | `cd backend && dotnet test` |
| 只跑併發測試（超賣、每人限購、重複送單、重複取消） | `cd backend && dotnet test --filter "FullyQualifiedName~ConcurrencyTests"` |
| 前端全部測試 | `cd frontend && npm test -- --watch=false` |
| 壓力測試（k6） | 見 [loadtest/README.md](loadtest/README.md) |

---

## 2. 示範帳號與操作情境

| 帳號 | 密碼 | 會員等級 |
|---|---|---|
| `vip@example.com` | `Demo1234` | VIP 會員 |
| `member@example.com` | `Demo5678` | 一般會員 |

**建議的操作流程**（約 3 分鐘）：

1. 用 **VIP 會員**登入 → 商品列表依類別篩選 → 點 **P003 大和號（限定版）**。
2. 選數量 → 確認訂單（看到金額摘要與運費）→ 確認購買 → 訂單成立。
3. 到「我的訂單」→ 點進剛成立的訂單 → 取消訂單，庫存會加回去。
4. 登出，改用**一般會員**登入 → 點 P003，會看到「此商品限 VIP 會員購買」。

其他可以操作的情境：

| 商品 | 情境 |
|---|---|
| P001 虎式戰車 | 一般購買流程；買 2 盒以上滿 NT$2,000 免運 |
| P003 大和號（限定版） | VIP 限定、每人限購 1 盒；併發測試的主角 |
| P004 雪曼戰車（再販） | 預購尚未開放（開賣時間寫在設定檔） |
| P005 颶風式戰鬥機 | 已售完 |
| 任一帳號 | 密碼連續輸錯 3 次，帳號鎖定 15 分鐘 |

> 資料存在記憶體中，重新啟動後端後，庫存與訂單會回到初始狀態。

---

## 3. 功能對照題目需求

| 題目需求 | 實作位置 |
|---|---|
| 登入：輸入帳密 → 呼叫 API 驗證 → 跳轉商品頁 | 前端 `features/login/`；後端 `POST /api/auth/login`（JWT） |
| 交易須在登入狀態下使用 | 前端 `authGuard`、`authInterceptor`；後端 Fallback Policy 預設所有 API 都要登入 |
| **Step 1**：透過 API 取得商品清單並顯示，選擇商品、輸入訂購資訊 | 商品列表 `features/products/product-list/`（依類別篩選）、商品詳情 `product-detail/`（數量驗證：不超過還能買的數量） |
| **Step 2**：透過 API 檢核訂單，顯示檢核結果與訂單摘要 | 確認頁 `features/checkout/`；`POST /api/orders/validate`（不扣庫存，回傳金額摘要或錯誤代碼清單） |
| **Step 3**：確認後建立訂單，顯示訂單成立畫面 | `POST /api/orders`（重新檢核並扣庫存）；訂單頁 `features/orders/` 重新整理也能透過 API 顯示 |
| 系統可能面臨短時間大量交易請求 | 見[第 6 節](#6-高併發處理) |

額外完成：我的訂單列表、取消訂單（付款前）、深色模式、響應式版面（手機單欄）、載入中／無資料／錯誤三種畫面狀態。

---

## 4. 架構

```mermaid
flowchart LR
    B[瀏覽器<br/>Angular SPA] --> N[nginx<br/>靜態檔＋CSP]
    N -->|/api/*| A

    subgraph A[ASP.NET Core Web API]
        direction TB
        M[Middleware<br/>安全性標頭 → 例外處理 → CORS<br/>→ JWT 驗證 → 授權 → 限流] --> C[Controllers<br/>Auth / Products / Orders]
        C --> S[Services<br/>OrderService・StockService<br/>每個商品一把鎖]
        S --> R[Repositories<br/>介面＋記憶體實作]
    end
```

```
AdModelShop/
├─ backend/
│  ├─ AdModelShop.Api/          Controllers、Services、Repositories、Domain、Options、Infrastructure
│  └─ AdModelShop.Tests/        單元測試、整合測試、併發測試
├─ frontend/src/app/
│  ├─ core/                     登入狀態、Guard、Interceptor
│  ├─ shared/                   版面與共用元件
│  └─ features/                 login、products、checkout、orders
├─ docs/設計決策.md
└─ docker-compose.yml
```

---

## 5. API 一覽

除了登入與健康檢查，所有 API 都需要 `Authorization: Bearer <token>`。錯誤回應一律使用 [ProblemDetails（RFC 9457）](https://www.rfc-editor.org/rfc/rfc9457) 格式；完整規格請在開發環境開啟 Scalar 文件頁。

| 方法 | 路徑 | 說明 |
|---|---|---|
| POST | `/api/auth/login` | 登入，回傳 access token、到期時間與會員資料（Email 已遮蔽） |
| GET | `/api/auth/me` | 目前登入的會員 |
| GET | `/api/products` | 商品清單 |
| GET | `/api/products/{code}` | 單一商品，含目前會員還能買幾盒、運費規則 |
| POST | `/api/orders/validate` | 檢核訂單：200 回傳金額摘要；422 回傳錯誤代碼清單；**不扣庫存** |
| POST | `/api/orders` | 建立訂單：需要 `Idempotency-Key` 標頭；重新檢核後扣庫存，回傳 201 |
| GET | `/api/orders` | 我的訂單（新的在前） |
| GET | `/api/orders/{id}` | 訂單明細；只能查自己的訂單，否則 404 |
| POST | `/api/orders/{id}/cancel` | 取消訂單並釋出庫存；重複取消回傳相同結果 |
| GET | `/health` | 健康檢查 |

**狀態碼**：400 格式錯誤（欄位驗證）、401 未登入或 token 過期、404 找不到、422 業務規則不通過、429 下單太頻繁（附 `Retry-After`）。

**業務錯誤代碼**：`PRODUCT_NOT_FOUND`、`NOT_ON_SALE_YET`、`SOLD_OUT`、`MEMBER_ONLY`、`INVALID_QUANTITY`、`PURCHASE_LIMIT_EXCEEDED`、`INSUFFICIENT_STOCK`、`IDEMPOTENCY_KEY_REUSED`。

**金額規則**：小計 = 單價 × 數量；小計滿 NT$2,000 免運，未滿運費 NT$100；全部由後端計算，不信任前端傳入的金額。

---

## 6. 高併發處理

| 問題 | 做法 | 證明 |
|---|---|---|
| 超賣：多人同時看到「剩 1 盒」都扣成功 | 每個商品一把鎖，鎖內「檢查庫存 → 扣除」一次完成 | 200 位 VIP 同時搶 100 盒 → 剛好 100 筆成功、庫存 0 |
| 超過每人限購：同一人開兩個分頁同時下單 | 同一把鎖內同時檢查並累加該會員的已購數量 | 同一人同時送 10 筆、限購 2 → 剛好 2 筆成功 |
| 重複送單：網路逾時後重試、連點 | 前端產生 `Idempotency-Key`，重試沿用；後端相同 key 只執行一次並回傳相同結果 | 同一個 key 同時送 20 次 → 只建立 1 筆訂單，20 個回應相同 |
| 重複取消：庫存被加回兩次 | 訂單狀態用比較並交換（CAS）只轉換一次 | 同一筆訂單同時取消 20 次 → 庫存只加回一次 |
| 瞬間大量請求 | 建立訂單依會員限流（Token Bucket，最多連續 5 次、每 2 秒補 1 次），超過回 429 | 前端顯示「目前購買人數眾多」並倒數 |
| 前端重複送出 | 送出後按鈕停用＋`exhaustMap` 忽略進行中的重複點擊；查詢類請求遇到暫時性錯誤自動重試 | 前端單元測試 |

拿掉鎖做反向驗證時，200 人搶 100 盒會成功 103～107 筆，證明測試確實能抓到超賣。

**壓力測試**：以 k6 模擬 1,000 位會員同時搶購（約 2,000 次請求／秒），p95 回應時間約 20 ms、錯誤率 0%，結束後庫存與每人限購都正確。情境、執行方式與完整數據見 [loadtest/README.md](loadtest/README.md)。

為什麼這樣選、其他方案的取捨、以及換成資料庫或多台伺服器時怎麼做，請見[設計決策文件第 5 節](docs/設計決策.md#5-高併發設計)。

---

## 7. 資安防護

| 風險 | 防護方式 |
|---|---|
| 暴力破解密碼 | 同一帳號連續輸錯 3 次鎖定 15 分鐘 |
| 帳號列舉（試出哪些 Email 有註冊） | 帳號不存在與密碼錯誤回傳相同訊息 |
| 密碼外洩 | 以 ASP.NET Core Identity 的 `PasswordHasher`（PBKDF2 加鹽）雜湊後儲存 |
| Token 被盜用或偽造 | JWT 有效期 15 分鐘（時間誤差只容許 30 秒）；驗證簽章、發行者、對象與到期時間，只接受 HS256 演算法 |
| 簽章密鑰外洩 | 正式密鑰不進 repo：本機用 user-secrets，部署用環境變數；未設定或少於 32 字元時拒絕啟動。repo 中只有明確標示用途的示範密鑰（`docker-compose.yml`，供一行指令啟動）與測試用密鑰 |
| 越權查看他人訂單 | 使用者身分一律從 token 取得；查不到自己的訂單一律回 404，不透露訂單是否存在 |
| 竄改金額 | 訂單請求只接受商品代號與數量，金額全部由後端計算 |
| 輸入格式錯誤或惡意輸入 | 前後端都驗證，以後端為準（DataAnnotations 驗格式、Service 驗業務規則） |
| 錯誤訊息洩漏內部資訊 | 全域例外處理只回傳通用訊息與 traceId，不回 stack trace |
| 個資外洩 | 回應與操作紀錄中的 Email 一律遮蔽（例：`v**@example.com`） |
| XSS | Angular 預設跳脫輸出；前端頁面 CSP 禁止外部與內嵌程式（`script-src 'self'`） |
| 點擊劫持 | `X-Frame-Options: DENY` 與 CSP `frame-ancestors 'none'` |
| MIME 類型混淆、網址外流、快取個資 | `X-Content-Type-Options: nosniff`、`Referrer-Policy`、API 回應 `Cache-Control: no-store` |
| 跨站呼叫 API | 前端與 API 同源（開發用 proxy、部署用 nginx）；CORS 白名單預設關閉 |
| 開放式重新導向 | 登入後的 `returnUrl` 只接受站內路徑 |
| 降級為 HTTP | 非開發環境啟用 HSTS |
| 惡意大量下單 | 依會員限流，超過回 429 |
| 事後追查 | 結構化操作紀錄：登入成功／失敗／鎖定、建立與取消訂單 |

---

## 8. 未實作的部分與預計做法

題目以登入與訂購流程為範圍，以下項目沒有實作，但已規劃做法：

| 項目 | 預計做法 |
|---|---|
| 資料庫 | 已完成設計（ER 圖、索引、交易邊界、條件式 UPDATE），見[設計決策文件第 7 節](docs/設計決策.md#7-資料庫設計)。Repository 已抽介面，替換實作即可 |
| 付款 | 訂單成立後為「待付款」並保留庫存 15 分鐘串接金流；逾時未付款由背景服務呼叫既有的取消流程，把庫存加回去（避免搶到不付款佔住庫存） |
| 收件資訊 | 結帳時加入收件人、手機、地址；個資不放網址、前後端驗證、紀錄遮蔽 |
| 運費 | 目前以台灣本島固定運費＋滿額免運計算；離島、國際寄送需先有收件地址。訂單保存成立當時的運費，規則改了不影響已成立的訂單 |
| 登入期限 | 目前登入後固定 15 分鐘到期，沒有 Refresh Token；到期後呼叫 API 會導回登入頁並保留結帳內容。完整做法：Refresh Token 放 HttpOnly Cookie 並輪替（一併處理 CSRF）、閒置 15 分鐘自動登出且到期前倒數提醒、絕對上限 8 小時、登出時後端撤銷 |
| 多台伺服器 | 鎖、Idempotency、限流目前在單一程序的記憶體中；多台時改用資料庫條件式 UPDATE 或 Redis（`DECRBY`＋Lua），限流移到 API Gateway |
| 購物車 | 搶購採單品直接結帳；多商品需固定加鎖順序避免死結，或改用資料庫交易 |
| 會員註冊 | 題目不需要；做法為 Email 驗證＋密碼規則＋註冊限流 |
| 開賣倒數 | 倒數計時，時間到重新取得商品狀態 |

---

## 9. 圖片來源

商品圖目前為佔位圖。實際模型照片與製作、攝影者署名將於之後補上；照片若為完成品，會標示為「作例」。

本網站為作品集展示用途，並非真實商店。商品名稱為虛構，所有商品與訂單皆為模擬資料。
