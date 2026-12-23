import { Location } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OrderPage } from './order-page';
import { makeOrder } from './testing';
import { provideTaiwanTimeZone } from '../../core/time-zone';

describe('OrderPage', () => {
  let fixture: ComponentFixture<OrderPage>;
  let element: HTMLElement;
  let http: HttpTestingController;

  /** placed：模擬從確認頁導向時，瀏覽器歷史紀錄裡帶的狀態 */
  async function render(placed = false) {
    await TestBed.configureTestingModule({
      imports: [OrderPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTaiwanTimeZone(),
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    vi.spyOn(TestBed.inject(Location), 'getState').mockReturnValue(placed ? { placed: true } : {});
    fixture = TestBed.createComponent(OrderPage);
    fixture.componentRef.setInput('id', '20261223000001');
    element = fixture.nativeElement;
    await fixture.whenStable();
  }

  async function flushOrder() {
    http.expectOne('/api/orders/20261223000001').flush(makeOrder());
    await fixture.whenStable();
  }

  afterEach(() => http.verify());

  it('loaded_showsOrderIdStatusAndTaiwanTime', async () => {
    await render();
    await flushOrder();

    expect(element.querySelector('.order-id')?.textContent).toBe('20261223000001');
    expect(element.textContent).toContain('已成立（待付款）');
    expect(element.textContent).toContain('2026/12/23 13:09:06');
  });

  it('justPlaced_showsSuccessHeadingAndCheckoutSteps', async () => {
    await render(true);
    await flushOrder();

    expect(element.querySelector('h1')?.textContent).toContain('訂單已成立');
    expect(element.querySelector('app-checkout-steps')).not.toBeNull();
    expect(element.querySelector('.breadcrumb')).toBeNull();
    expect(element.textContent).toContain('查看我的訂單');
  });

  it('openedFromOrderList_showsDetailTitleAndBreadcrumb', async () => {
    await render();
    await flushOrder();

    expect(element.querySelector('h1')?.textContent).toContain('訂單明細');
    expect(element.querySelector('app-checkout-steps')).toBeNull();
    const breadcrumbLink = element.querySelector('.breadcrumb a');
    expect(breadcrumbLink?.getAttribute('href')).toBe('/orders');
    expect(element.querySelector('.breadcrumb [aria-current="page"]')?.textContent).toContain(
      '20261223000001',
    );
  });

  it('notFound_showsMessageWithoutRetry', async () => {
    await render();
    http
      .expectOne('/api/orders/20261223000001')
      .flush(null, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    expect(element.textContent).toContain('找不到這筆訂單');
    expect(element.textContent).not.toContain('重新載入');
  });

  it('serverError_retrySendsNewRequest', async () => {
    await render();
    http
      .expectOne('/api/orders/20261223000001')
      .flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();

    [...element.querySelectorAll('button')]
      .find((b) => b.textContent?.includes('重新載入'))!
      .click();
    await fixture.whenStable();

    await flushOrder();
    expect(element.querySelector('.order-id')?.textContent).toBe('20261223000001');
  });
});
