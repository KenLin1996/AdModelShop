import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { AuthSession, LoginRequest, LoginResponse, UserSummary } from './auth.models';

const STORAGE_KEY = 'shop.session';

/**
 * 登入狀態的唯一來源。
 * token 存在 sessionStorage：重新整理頁面仍保持登入，關閉分頁就清除。
 * 取捨：sessionStorage 可被頁面上的 JavaScript 讀取，XSS 時有外洩風險；
 * 改用 HttpOnly Cookie 可避免，但要另外處理 CSRF（見設計決策文件）。
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = signal<AuthSession | null>(restoreSession());

  /** 目前登入的使用者；畫面（頁首的姓名、會員等級）直接讀這個 signal。 */
  readonly currentUser = computed<UserSummary | null>(() => this.session()?.user ?? null);

  login(request: LoginRequest): Observable<UserSummary> {
    return this.http.post<LoginResponse>('/api/auth/login', request).pipe(
      map((response) => ({
        accessToken: response.accessToken,
        expiresAt: Date.parse(response.expiresAt),
        user: response.user,
      })),
      tap((session) => this.saveSession(session)),
      map((session) => session.user),
    );
  }

  logout(): void {
    sessionStorage.removeItem(STORAGE_KEY);
    this.session.set(null);
  }

  /**
   * 是否登入且 token 尚未到期。
   * 到期判斷要看「現在的時間」，signal 不會因為時間經過而自動更新，所以寫成方法，在 Guard 導頁時呼叫。
   */
  isAuthenticated(): boolean {
    return this.accessToken() !== null;
  }

  /** 尚未到期的 token；已到期就順便清除登入狀態。 */
  accessToken(): string | null {
    const session = this.session();
    if (session === null) {
      return null;
    }
    if (session.expiresAt <= Date.now()) {
      this.logout();
      return null;
    }
    return session.accessToken;
  }

  private saveSession(session: AuthSession): void {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    this.session.set(session);
  }
}

/** 從 sessionStorage 還原；內容被竄改成不正確的格式或已經到期，都視為未登入。 */
function restoreSession(): AuthSession | null {
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    return null;
  }

  try {
    const value: unknown = JSON.parse(raw);
    if (isAuthSession(value) && value.expiresAt > Date.now()) {
      return value;
    }
  } catch {
    // JSON 格式錯誤，當作沒有登入資料
  }

  sessionStorage.removeItem(STORAGE_KEY);
  return null;
}

function isAuthSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const session = value as Partial<AuthSession>;
  return (
    typeof session.accessToken === 'string' &&
    typeof session.expiresAt === 'number' &&
    typeof session.user?.name === 'string' &&
    typeof session.user.maskedEmail === 'string' &&
    (session.user.memberTier === 'VIP' || session.user.memberTier === 'REGULAR')
  );
}
