import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { authGuard, guestGuard } from './auth.guard';
import { storeSession } from './testing';

describe('authGuard / guestGuard', () => {
  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/products/P003' } as RouterStateSnapshot;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.resetTestingModule();
  });

  function configure() {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
  }

  it('authGuard_loggedIn_allowsNavigation', () => {
    storeSession();
    configure();

    const result = TestBed.runInInjectionContext(() => authGuard(route, state));

    expect(result).toBe(true);
  });

  it('authGuard_notLoggedIn_redirectsToLoginWithReturnUrl', () => {
    configure();

    const result = TestBed.runInInjectionContext(() => authGuard(route, state));

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe(
      '/login?returnUrl=%2Fproducts%2FP003',
    );
  });

  it('authGuard_tokenExpired_redirectsToLogin', () => {
    storeSession({ expiresAt: Date.now() - 1 });
    configure();

    const result = TestBed.runInInjectionContext(() => authGuard(route, state));

    expect(result).toBeInstanceOf(UrlTree);
  });

  it('guestGuard_loggedIn_redirectsToProducts', () => {
    storeSession();
    configure();

    const result = TestBed.runInInjectionContext(() => guestGuard(route, state));

    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/products');
  });

  it('guestGuard_notLoggedIn_allowsLoginPage', () => {
    configure();

    const result = TestBed.runInInjectionContext(() => guestGuard(route, state));

    expect(result).toBe(true);
  });
});
