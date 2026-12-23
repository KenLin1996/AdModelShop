import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { retry, throwError, timer } from 'rxjs';

/** 第一次失敗後最多再試的次數 */
export const MAX_RETRIES = 2;
/** 第 n 次重試前等待 n × 這個毫秒數，逐次拉長，避免伺服器忙碌時再被瞬間打一波 */
export const RETRY_DELAY_MS = 500;

/**
 * 暫時性錯誤：連不上（status 0）、閘道錯誤、服務暫停、閘道逾時，稍等一下通常就會恢復。
 * 4xx 是請求本身的問題、500 是程式錯誤，重試也不會變好，直接交給頁面顯示。
 * 429 不在這裡重試：要照後端的 Retry-After 讓使用者等，由頁面處理。
 */
const TRANSIENT_STATUSES = new Set([0, 502, 503, 504]);

/**
 * 只自動重試 GET：讀取重送幾次結果都一樣。
 * 下單（POST）不自動重試：使用者可能以為只送了一次，交給使用者手動重送，
 * 重送時沿用同一個 Idempotency-Key，由後端保證不重複建單。
 */
export const retryInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.method !== 'GET') {
    return next(request);
  }

  return next(request).pipe(
    retry({
      count: MAX_RETRIES,
      delay: (error: unknown, retryCount: number) =>
        error instanceof HttpErrorResponse && TRANSIENT_STATUSES.has(error.status)
          ? timer(retryCount * RETRY_DELAY_MS)
          : throwError(() => error),
    }),
  );
};
