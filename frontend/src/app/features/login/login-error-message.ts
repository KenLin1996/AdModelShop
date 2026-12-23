import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { readProblemDetails, readRetryAfterSeconds } from '../../core/api/problem-details';

/** 把登入 API 的錯誤轉成給使用者看的訊息；訊息內容以後端回傳的為主。 */
export function toLoginErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return '系統發生錯誤，請稍後再試';
  }

  // status 0：請求沒有送到伺服器（斷線、後端沒啟動）
  if (error.status === 0) {
    return '無法連線到伺服器，請確認網路後再試';
  }

  const problem = readProblemDetails(error);
  switch (error.status) {
    case HttpStatusCode.Unauthorized:
      return problem?.title ?? '帳號或密碼錯誤';
    case HttpStatusCode.TooManyRequests: {
      const seconds = readRetryAfterSeconds(error);
      const wait = seconds ? `，請 ${Math.ceil(seconds / 60)} 分鐘後再試` : '，請稍後再試';
      return `登入失敗次數過多，帳號已暫時鎖定${wait}`;
    }
    case HttpStatusCode.BadRequest:
      return problem?.title ?? '輸入資料格式不正確';
    default:
      return '系統發生錯誤，請稍後再試';
  }
}
