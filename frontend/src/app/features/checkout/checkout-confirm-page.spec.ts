import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { storeSession } from '../../core/auth/testing';
import { makeOrder, makeValidation } from '../orders/testing';
import { ProductApi } from '../products/product-api';
import { CheckoutConfirmPage } from './checkout-confirm-page';
import { IdempotencyKeyStore } from './idempotency-key-store';

describe('CheckoutConfirmPage', () => {
  let fixture: ComponentFixture<CheckoutConfirmPage>;
  let element: HTMLElement;
  let http: HttpTestingController;
  let navigate: ReturnType<typeof vi.spyOn>;

  async function render(product?: string, quantity?: string) {
    storeSession();
    await TestBed.configureTestingModule({
      imports: [CheckoutConfirmPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(CheckoutConfirmPage);
    fixture.componentRef.setInput('product', product);
    fixture.componentRef.setInput('quantity', quantity);
    element = fixture.nativeElement;
    await fixture.whenStable();
  }

  /** 進入頁面並讓檢核通過 */
  async function renderValidated() {
    await render('P001', '2');
    http.expectOne('/api/orders/validate').flush(makeValidation());
    await fixture.whenStable();
  }

  const confirmButton = () =>
    [...element.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      ['確認購買', '送出中', '請稍候'].some((text) => b.textContent?.includes(text)),
    )!;

  const unprocessable = { status: 422, statusText: 'Unprocessable Entity' };

  afterEach(() => {
    http.verify();
    sessionStorage.clear();
    vi.useRealTimers();
  });

  it('invalidQueryParams_showsMessageWithoutCallingApi', async () => {
    await render('P001', 'abc');

    expect(element.textContent).toContain('購買資訊不完整');
  });

  it('validateSuccess_sendsRequestAndShowsSummary', async () => {
    await render('P001', '2');

    const request = http.expectOne('/api/orders/validate');
    expect(request.request.body).toEqual({ productCode: 'P001', quantity: 2 });
    request.flush(makeValidation());
    await fixture.whenStable();

    expect(element.querySelector('app-order-summary')?.textContent).toContain('NT$ 2,400');
    // 結帳步驟停在第 2 步
    expect(element.querySelector('[aria-current="step"]')?.textContent).toContain('確認訂單');
    expect(confirmButton().disabled).toBe(false);
  });

  it('validate422_showsEveryErrorMessage', async () => {
    await render('P003', '5');

    http.expectOne('/api/orders/validate').flush(
      {
        status: 422,
        errors: [
          { code: 'MEMBER_ONLY', message: '此商品限 VIP 會員購買' },
          { code: 'PURCHASE_LIMIT_EXCEEDED', message: '每人限購 1 個，您還可以購買 1 個' },
        ],
      },
      unprocessable,
    );
    await fixture.whenStable();

    expect(element.textContent).toContain('此商品限 VIP 會員購買');
    expect(element.textContent).toContain('每人限購 1 個');
    expect(confirmButton()).toBeUndefined();
  });

  it('rapidClicks_sendsOnlyOneCreateRequest', async () => {
    await renderValidated();

    // 同步連點三次：畫面還沒更新、按鈕還沒變成 disabled，靠 exhaustMap 忽略後兩次
    confirmButton().click();
    confirmButton().click();
    confirmButton().click();

    const requests = http.match('/api/orders');
    expect(requests).toHaveLength(1);
    requests[0].flush(makeOrder());
  });

  it('create_sendsStoredIdempotencyKeyHeader', async () => {
    await renderValidated();
    const storedKey = TestBed.inject(IdempotencyKeyStore).getOrCreate('P001', 2);

    confirmButton().click();

    const request = http.expectOne('/api/orders');
    expect(request.request.headers.get('Idempotency-Key')).toBe(storedKey);
    request.flush(makeOrder());
  });

  it('createSuccess_clearsKeyInvalidatesCacheAndReplacesUrl', async () => {
    await renderValidated();
    const invalidate = vi.spyOn(TestBed.inject(ProductApi), 'invalidateProducts');

    confirmButton().click();
    http.expectOne('/api/orders').flush(makeOrder({ id: '20261223000009' }));

    expect(navigate).toHaveBeenCalledWith(['/orders', '20261223000009'], {
      replaceUrl: true,
      state: { placed: true },
    });
    expect(invalidate).toHaveBeenCalled();
    expect(sessionStorage.getItem('shop.checkout')).toBeNull();
  });

  it('networkError_retryUsesSameKey', async () => {
    await renderValidated();

    confirmButton().click();
    const first = http.expectOne('/api/orders');
    first.error(new ProgressEvent('error'));
    await fixture.whenStable();

    expect(element.textContent).toContain('重新送出不會重複建立訂單');
    confirmButton().click();
    const second = http.expectOne('/api/orders');

    expect(second.request.headers.get('Idempotency-Key')).toBe(
      first.request.headers.get('Idempotency-Key'),
    );
    second.flush(makeOrder());
  });

  it('create429_countsDownThenAllowsRetryWithSameKey', async () => {
    // 只模擬 setInterval（rxjs timer 用它倒數），Angular 更新畫面用的計時器維持真實
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    await renderValidated();

    confirmButton().click();
    const first = http.expectOne('/api/orders');
    first.flush(
      { status: 429, title: '目前購買人數眾多，請 2 秒後再試' },
      { status: 429, statusText: 'Too Many Requests', headers: { 'Retry-After': '2' } },
    );
    await fixture.whenStable();

    expect(element.textContent).toContain('目前購買人數眾多，請 2 秒後再試');
    expect(confirmButton().disabled).toBe(true);

    vi.advanceTimersByTime(1000);
    await fixture.whenStable();
    expect(element.textContent).toContain('請 1 秒後再試');
    expect(confirmButton().disabled).toBe(true);

    vi.advanceTimersByTime(1000);
    await fixture.whenStable();
    expect(confirmButton().disabled).toBe(false);

    confirmButton().click();
    const retry = http.expectOne('/api/orders');
    expect(retry.request.headers.get('Idempotency-Key')).toBe(
      first.request.headers.get('Idempotency-Key'),
    );
    retry.flush(makeOrder());
  });

  it('create422_showsReasonAndClearsKey', async () => {
    await renderValidated();

    confirmButton().click();
    http
      .expectOne('/api/orders')
      .flush(
        { status: 422, errors: [{ code: 'SOLD_OUT', message: '此商品已售完' }] },
        unprocessable,
      );
    await fixture.whenStable();

    expect(element.textContent).toContain('此商品已售完');
    expect(sessionStorage.getItem('shop.checkout')).toBeNull();
  });
});
