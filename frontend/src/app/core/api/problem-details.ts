import { HttpErrorResponse } from '@angular/common/http';

/** 業務規則錯誤（422）清單中的一筆，對應後端的 OrderErrorResponse。 */
export interface ApiErrorItem {
  code: string;
  message: string;
}

/**
 * 後端統一的錯誤格式（RFC 9457 ProblemDetails）。
 * `errors` 依狀態碼不同：400 是「欄位 → 訊息清單」，422 是錯誤代碼清單。
 */
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  traceId?: string;
  code?: string;
  errors?: Record<string, string[]> | ApiErrorItem[];
}

/** 從錯誤回應取出 ProblemDetails；連線失敗或回應不是這個格式時回傳 null。 */
export function readProblemDetails(error: HttpErrorResponse): ProblemDetails | null {
  const body: unknown = error.error;
  return typeof body === 'object' && body !== null && 'status' in body ? (body as ProblemDetails) : null;
}

/** 讀取 Retry-After 標頭（秒數格式）；沒有或格式不正確時回傳 null。 */
export function readRetryAfterSeconds(error: HttpErrorResponse): number | null {
  const value = Number(error.headers.get('Retry-After'));
  return Number.isFinite(value) && value > 0 ? Math.ceil(value) : null;
}
