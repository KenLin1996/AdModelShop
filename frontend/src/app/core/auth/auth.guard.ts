import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * 未登入（或 token 已到期）時導回登入頁，並記下原本要去的網址。
 * 這只是改善使用體驗；真正的保護在後端，沒有有效 token 的 API 請求一律回 401。
 */
export const authGuard: CanActivateFn = (_route, state) => {
  if (inject(AuthService).isAuthenticated()) {
    return true;
  }
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** 已登入的使用者不需要再看到登入頁，直接進商品列表。 */
export const guestGuard: CanActivateFn = () =>
  inject(AuthService).isAuthenticated() ? inject(Router).createUrlTree(['/products']) : true;
