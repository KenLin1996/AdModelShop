import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { LoginPage } from './login-page';

describe('LoginPage', () => {
  let fixture: ComponentFixture<LoginPage>;
  let element: HTMLElement;
  let http: HttpTestingController;
  let navigateByUrl: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    navigateByUrl = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(LoginPage);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  async function fillAndSubmit(email: string, password: string) {
    setValue('#email', email);
    setValue('#password', password);
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  function setValue(selector: string, value: string) {
    const input = element.querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
  }

  const submitButton = () => element.querySelector<HTMLButtonElement>('button[type="submit"]')!;

  it('submit_invalidFormat_showsFieldErrorsWithoutCallingApi', async () => {
    await fillAndSubmit('not-an-email', 'short');

    expect(element.textContent).toContain('Email 格式不正確');
    expect(element.textContent).toContain('密碼須為 6～16 碼英數混合');
    expect(element.querySelector('#email')!.getAttribute('aria-invalid')).toBe('true');
    http.expectNone('/api/auth/login');
  });

  it('submit_valid_disablesButtonUntilResponseThenNavigates', async () => {
    fixture.componentRef.setInput('returnUrl', '/products/P003');
    await fillAndSubmit('vip@example.com', 'Demo1234');

    expect(submitButton().disabled).toBe(true);
    expect(submitButton().textContent).toContain('登入中');

    http.expectOne('/api/auth/login').flush({
      accessToken: 'abc',
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
      user: { name: '王小明', maskedEmail: 'v**@example.com', memberTier: 'VIP' },
    });
    await fixture.whenStable();

    expect(navigateByUrl).toHaveBeenCalledWith('/products/P003');
    expect(submitButton().disabled).toBe(false);
  });

  it('submit_twiceWhilePending_sendsOneRequest', async () => {
    await fillAndSubmit('vip@example.com', 'Demo1234');
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    // expectOne：多於一個請求時會失敗
    http.expectOne('/api/auth/login').flush(null, { status: 500, statusText: 'Server Error' });
  });

  it('submit_wrongPassword_showsServerMessageAndClearsPassword', async () => {
    await fillAndSubmit('vip@example.com', 'Wrong1234');

    http
      .expectOne('/api/auth/login')
      .flush({ status: 401, title: '帳號或密碼錯誤' }, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();

    expect(element.querySelector('[aria-live="polite"]')!.textContent).toContain('帳號或密碼錯誤');
    expect(element.querySelector<HTMLInputElement>('#password')!.value).toBe('');
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('reasonExpired_showsTimeoutNotice', async () => {
    fixture.componentRef.setInput('reason', 'expired');
    await fixture.whenStable();

    expect(element.textContent).toContain('登入已逾時');
  });
});
