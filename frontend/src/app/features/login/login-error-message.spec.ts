import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { toLoginErrorMessage } from './login-error-message';

describe('toLoginErrorMessage', () => {
  it('networkError_returnsConnectionMessage', () => {
    expect(toLoginErrorMessage(new HttpErrorResponse({ status: 0 }))).toContain('無法連線');
  });

  it('unauthorized_usesServerTitle', () => {
    const error = new HttpErrorResponse({
      status: 401,
      error: { status: 401, title: '帳號或密碼錯誤', code: 'INVALID_CREDENTIALS' },
    });

    expect(toLoginErrorMessage(error)).toBe('帳號或密碼錯誤');
  });

  it('locked_convertsRetryAfterSecondsToMinutes', () => {
    const error = new HttpErrorResponse({
      status: 429,
      headers: new HttpHeaders({ 'Retry-After': '900' }),
      error: { status: 429, code: 'LOGIN_LOCKED' },
    });

    expect(toLoginErrorMessage(error)).toContain('請 15 分鐘後再試');
  });

  it('lockedWithoutRetryAfter_asksToTryLater', () => {
    expect(toLoginErrorMessage(new HttpErrorResponse({ status: 429 }))).toContain('請稍後再試');
  });

  it('serverError_returnsGenericMessage', () => {
    expect(toLoginErrorMessage(new HttpErrorResponse({ status: 500 }))).toBe('系統發生錯誤，請稍後再試');
  });
});
