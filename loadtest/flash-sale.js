// 搶購情境，用法見 loadtest/README.md。每個虛擬使用者（VU）是一位會員：
// - shoppers：一般會員，照前端流程反覆「看商品 → 檢核 → 檢核通過才下單」，每次間隔 1 秒
// - rushers：不經前端、每 0.2 秒直接呼叫下單 API 的使用者（例如搶購腳本），限流要擋的對象
import http from 'k6/http';
import exec from 'k6/execution';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';
const PROFILE = __ENV.PROFILE || 'low';
const PASSWORD = 'LoadTest1234';
const USER_COUNT = 1000;
// 會被搶購的三個商品：一般商品 P001、P002，限定版 P003（庫存 100、每人限購 1）
const PRODUCT_CODES = ['P001', 'P002', 'P003'];

const profiles = {
  // 低流量：20 位一般會員持續操作 30 秒
  low: {
    shoppers: { executor: 'constant-vus', exec: 'shop', vus: 20, duration: '30s' },
  },
  // 高流量：10 秒內增加到 900 位一般會員，維持 30 秒；另有 100 位腳本使用者從開賣就連續下單
  high: {
    shoppers: {
      executor: 'ramping-vus',
      exec: 'shop',
      startVUs: 0,
      stages: [
        { duration: '10s', target: 900 },
        { duration: '30s', target: 900 },
        { duration: '5s', target: 0 },
      ],
      gracefulRampDown: '5s',
    },
    rushers: { executor: 'constant-vus', exec: 'rush', vus: 100, duration: '45s' },
  },
};

export const options = {
  scenarios: profiles[PROFILE],
  // 1000 個帳號登入需要時間（密碼雜湊刻意設計得慢）
  setupTimeout: '3m',
  teardownTimeout: '3m',
  // 422（業務規則拒絕）與 429（限流）是預期中的回應，不算錯誤；只有 5xx、逾時等才算失敗
  // 統計只看搶購情境（排除開始前的登入與結束後的檢查）；門檻也讓各 API 的數字出現在結果摘要
  thresholds: {
    'http_req_failed{phase:sale}': ['rate<0.01'],
    'http_req_duration{phase:sale}': ['p(95)<500'],
    'http_reqs{phase:sale}': ['count>0'],
    'http_req_duration{name:products}': ['p(95)<500'],
    'http_req_duration{name:validate}': ['p(95)<500'],
    'http_req_duration{name:create-order}': ['p(95)<500'],
    'order_attempts{scenario:shoppers}': ['count>0'],
    'orders_created{scenario:shoppers}': ['count>=0'],
    'orders_rejected{scenario:shoppers}': ['count>=0'],
    'orders_rate_limited{scenario:shoppers}': ['count>=0'],
    'order_attempts{scenario:rushers}': ['count>=0'],
    'orders_created{scenario:rushers}': ['count>=0'],
    'orders_rejected{scenario:rushers}': ['count>=0'],
    'orders_rate_limited{scenario:rushers}': ['count>=0'],
    unexpected_responses: ['count==0'],
    checks: ['rate>0.99'],
  },
};
http.setResponseCallback(http.expectedStatuses(200, 201, 422, 429));

const orderAttempts = new Counter('order_attempts');
const ordersCreated = new Counter('orders_created');
const ordersRejected = new Counter('orders_rejected');
const ordersRateLimited = new Counter('orders_rate_limited');
const unexpectedResponses = new Counter('unexpected_responses');

function jsonHeaders(token, extra = {}) {
  return { headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...extra } };
}

// 搶購期間的請求加上 phase 標籤，統計時排除開始前的登入與結束後的檢查
function saleParams(token, name, extra) {
  return { ...jsonHeaders(token, extra), tags: { name, phase: 'sale' } };
}

// 每個 VU 在整個測試中編號唯一，對應到不同的會員
function currentToken(data) {
  return data.tokens[(exec.vu.idInTest - 1) % USER_COUNT];
}

function randomOrderBody() {
  const productCode = PRODUCT_CODES[Math.floor(Math.random() * PRODUCT_CODES.length)];
  return JSON.stringify({ productCode, quantity: 1 });
}

function createOrder(token, body) {
  const order = http.post(`${BASE_URL}/api/orders`, body,
    saleParams(token, 'create-order', { 'Idempotency-Key': crypto.randomUUID() }));
  orderAttempts.add(1);
  check(order, { '下單回 201、422 或 429': (r) => [201, 422, 429].includes(r.status) });
  if (order.status === 201) ordersCreated.add(1);
  else if (order.status === 422) ordersRejected.add(1);
  else if (order.status === 429) ordersRateLimited.add(1);
  else unexpectedResponses.add(1, { status: String(order.status) });
}

function emailOf(index) {
  return `loadtest${String(index + 1).padStart(4, '0')}@example.com`;
}

// 先讓所有會員登入並記下開始時的庫存，壓測時只測交易流程
export function setup() {
  const tokens = [];
  for (let start = 0; start < USER_COUNT; start += 50) {
    const batch = [];
    for (let i = start; i < Math.min(start + 50, USER_COUNT); i++) {
      batch.push(['POST', `${BASE_URL}/api/auth/login`,
        JSON.stringify({ email: emailOf(i), password: PASSWORD }),
        { headers: { 'Content-Type': 'application/json' }, tags: { name: 'setup-login' } }]);
    }
    for (const res of http.batch(batch)) {
      if (res.status !== 200) throw new Error(`壓測帳號登入失敗：${res.status}，請確認後端以 LoadTest 環境啟動`);
      tokens.push(res.json('accessToken'));
    }
  }
  return { tokens, initialProducts: fetchProducts(tokens[0]) };
}

export function shop(data) {
  const token = currentToken(data);
  const body = randomOrderBody();

  const list = http.get(`${BASE_URL}/api/products`, saleParams(token, 'products'));
  check(list, { '商品清單 200': (r) => r.status === 200 });

  const validation = http.post(`${BASE_URL}/api/orders/validate`, body, saleParams(token, 'validate'));
  check(validation, { '檢核回 200 或 422': (r) => r.status === 200 || r.status === 422 });

  // 檢核通過才下單，和前端流程一致；每次購買用新的 Idempotency-Key
  if (validation.status === 200) {
    createOrder(token, body);
  }

  // 模擬使用者看畫面、點按鈕的間隔
  sleep(1);
}

export function rush(data) {
  createOrder(currentToken(data), randomOrderBody());
  sleep(0.2);
}

// 壓測結束後驗證資料正確性：庫存從未變負數、賣出數量與訂單吻合、沒有人超過限購
export function teardown(data) {
  const before = data.initialProducts;
  const after = fetchProducts(data.tokens[0]);
  const soldByProduct = {};
  let overLimitUsers = 0;

  for (let start = 0; start < data.tokens.length; start += 50) {
    const batch = data.tokens.slice(start, start + 50).map((token) =>
      ['GET', `${BASE_URL}/api/orders`, null, { ...jsonHeaders(token), tags: { name: 'teardown-orders' } }]);
    for (const res of http.batch(batch)) {
      const bought = {};
      for (const order of res.json()) {
        if (order.status === 'CANCELLED') continue;
        bought[order.productCode] = (bought[order.productCode] || 0) + order.quantity;
      }
      for (const [code, quantity] of Object.entries(bought)) {
        soldByProduct[code] = (soldByProduct[code] || 0) + quantity;
        if (quantity > before[code].purchaseLimit) overLimitUsers++;
      }
    }
  }

  const lines = PRODUCT_CODES.map((code) => {
    const sold = soldByProduct[code] || 0;
    const consistent = before[code].stock - after[code].stock === sold && after[code].stock >= 0;
    check(null, { [`${code} 庫存與訂單一致且未變負數`]: () => consistent });
    return `${code}：開始 ${before[code].stock}、剩餘 ${after[code].stock}、訂單合計 ${sold}${consistent ? '' : '（不一致！）'}`;
  });
  check(null, { '沒有會員超過每人限購': () => overLimitUsers === 0 });
  console.log(`\n資料正確性檢查\n${lines.join('\n')}\n超過每人限購的會員：${overLimitUsers}`);
}

function fetchProducts(token) {
  const res = http.get(`${BASE_URL}/api/products`, { ...jsonHeaders(token), tags: { name: 'setup-products' } });
  const byCode = {};
  for (const p of res.json()) byCode[p.code] = { stock: p.stock, purchaseLimit: p.purchaseLimit };
  return byCode;
}
