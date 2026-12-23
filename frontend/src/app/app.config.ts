import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { retryInterceptor } from './core/api/retry.interceptor';
import { authInterceptor } from './core/auth/auth.interceptor';
import { ThemeService } from './core/theme/theme.service';
import { provideTaiwanTimeZone } from './core/time-zone';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    // 順序：authInterceptor 在外層，重試的請求同樣帶著 token；401 不重試，直接由它導回登入
    provideHttpClient(withFetch(), withInterceptors([authInterceptor, retryInterceptor])),
    provideTaiwanTimeZone(),
    // 啟動時就套用使用者上次選的主題，不必等到頁首元件建立
    provideAppInitializer(() => {
      inject(ThemeService);
    }),
  ],
};
