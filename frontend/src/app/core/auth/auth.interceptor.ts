import { HttpErrorResponse, HttpInterceptorFn, HttpStatusCode } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const API_PREFIX = '/api/';
const LOGIN_URL = '/api/auth/login';

/**
 * 1. 只對自己的 API 帶 token，避免 token 被送到其他網站。
 * 2. 收到 401（token 到期或無效）時清除登入狀態並導回登入頁。
 *    登入 API 本身的 401 是「帳號或密碼錯誤」，交給登入頁顯示，不導頁。
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(API_PREFIX)) {
    return next(request);
  }

  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.accessToken();
  const authorizedRequest = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(authorizedRequest).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === HttpStatusCode.Unauthorized &&
        request.url !== LOGIN_URL
      ) {
        auth.logout();
        void router.navigate(['/login'], {
          queryParams: { reason: 'expired', returnUrl: router.url },
        });
      }
      // 錯誤仍往下傳，讓呼叫的頁面可以結束載入狀態
      return throwError(() => error);
    }),
  );
};
