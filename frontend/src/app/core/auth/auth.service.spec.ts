import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { storeSession } from './testing';

describe('AuthService', () => {
  function setup() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    return {
      service: TestBed.inject(AuthService),
      http: TestBed.inject(HttpTestingController),
    };
  }

  beforeEach(() => sessionStorage.clear());
  afterEach(() => vi.useRealTimers());

  it('login_success_storesSessionAndExposesUser', () => {
    const { service, http } = setup();
    let userName = '';

    service.login({ email: 'vip@example.com', password: 'Demo1234' }).subscribe((user) => (userName = user.name));
    const request = http.expectOne('/api/auth/login');
    expect(request.request.method).toBe('POST');
    request.flush({
      accessToken: 'abc',
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
      user: { name: '王小明', maskedEmail: 'v**@example.com', memberTier: 'VIP' },
    });

    expect(userName).toBe('王小明');
    expect(service.isAuthenticated()).toBe(true);
    expect(service.accessToken()).toBe('abc');
    expect(service.currentUser()?.memberTier).toBe('VIP');
    expect(sessionStorage.getItem('shop.session')).toContain('abc');
  });

  it('constructor_validStoredSession_restoresLogin', () => {
    storeSession();

    const { service } = setup();

    expect(service.isAuthenticated()).toBe(true);
    expect(service.currentUser()?.name).toBe('王小明');
  });

  it('constructor_expiredStoredSession_treatsAsLoggedOutAndClearsStorage', () => {
    storeSession({ expiresAt: Date.now() - 1 });

    const { service } = setup();

    expect(service.isAuthenticated()).toBe(false);
    expect(service.currentUser()).toBeNull();
    expect(sessionStorage.getItem('shop.session')).toBeNull();
  });

  it.each(['not-json', '{"accessToken":"abc"}', '{"accessToken":1,"expiresAt":"x","user":null}'])(
    'constructor_tamperedStoredSession_treatsAsLoggedOut (%s)',
    (raw) => {
      sessionStorage.setItem('shop.session', raw);

      const { service } = setup();

      expect(service.isAuthenticated()).toBe(false);
      expect(sessionStorage.getItem('shop.session')).toBeNull();
    },
  );

  it('accessToken_afterTokenExpires_returnsNullAndLogsOut', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-22T10:00:00+08:00'));
    storeSession({ expiresAt: Date.now() + 15 * 60 * 1000 });
    const { service } = setup();
    expect(service.isAuthenticated()).toBe(true);

    vi.setSystemTime(new Date('2026-12-22T10:15:00+08:00'));

    expect(service.accessToken()).toBeNull();
    expect(service.currentUser()).toBeNull();
  });

  it('logout_clearsSignalAndStorage', () => {
    storeSession();
    const { service } = setup();

    service.logout();

    expect(service.isAuthenticated()).toBe(false);
    expect(service.currentUser()).toBeNull();
    expect(sessionStorage.getItem('shop.session')).toBeNull();
  });
});
