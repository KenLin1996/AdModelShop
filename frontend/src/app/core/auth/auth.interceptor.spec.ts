import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';
import { storeSession } from './testing';

describe('authInterceptor', () => {
  function setup() {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    return {
      client: TestBed.inject(HttpClient),
      http: TestBed.inject(HttpTestingController),
      auth: TestBed.inject(AuthService),
      navigate,
    };
  }

  beforeEach(() => sessionStorage.clear());

  it('apiRequest_loggedIn_addsBearerToken', () => {
    storeSession({ accessToken: 'abc' });
    const { client, http } = setup();

    client.get('/api/products').subscribe();

    expect(http.expectOne('/api/products').request.headers.get('Authorization')).toBe('Bearer abc');
  });

  it('externalRequest_loggedIn_doesNotSendToken', () => {
    storeSession({ accessToken: 'abc' });
    const { client, http } = setup();

    client.get('https://cdn.example.com/data.json').subscribe();

    expect(http.expectOne('https://cdn.example.com/data.json').request.headers.has('Authorization')).toBe(false);
  });

  it('apiRequest_notLoggedIn_sendsWithoutToken', () => {
    const { client, http } = setup();

    client.get('/api/products').subscribe();

    expect(http.expectOne('/api/products').request.headers.has('Authorization')).toBe(false);
  });

  it('apiResponse401_logsOutAndRedirectsToLogin', () => {
    storeSession();
    const { client, http, auth, navigate } = setup();
    let receivedStatus = 0;

    client.get('/api/products').subscribe({ error: (error) => (receivedStatus = error.status) });
    http.expectOne('/api/products').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.isAuthenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { reason: 'expired', returnUrl: '/' },
    });
    // 錯誤仍傳給呼叫端
    expect(receivedStatus).toBe(401);
  });

  it('apiResponse401_keepsPendingCheckout', () => {
    // 重新登入回到確認頁後要沿用同一個 Idempotency-Key，才不會重複建單
    storeSession();
    const checkout = JSON.stringify({ productCode: 'P001', quantity: 1, key: 'k1' });
    sessionStorage.setItem('shop.checkout', checkout);
    const { client, http } = setup();

    client.post('/api/orders', {}).subscribe({ error: () => undefined });
    http.expectOne('/api/orders').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(sessionStorage.getItem('shop.checkout')).toBe(checkout);
  });

  it('loginResponse401_doesNotRedirect', () => {
    const { client, http, navigate } = setup();

    client.post('/api/auth/login', {}).subscribe({ error: () => undefined });
    http.expectOne('/api/auth/login').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(navigate).not.toHaveBeenCalled();
  });

  it('apiResponse500_keepsLoginState', () => {
    storeSession();
    const { client, http, auth, navigate } = setup();

    client.get('/api/products').subscribe({ error: () => undefined });
    http.expectOne('/api/products').flush(null, { status: 500, statusText: 'Server Error' });

    expect(auth.isAuthenticated()).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });
});
