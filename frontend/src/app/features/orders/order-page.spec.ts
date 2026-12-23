import { Location } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProductApi } from '../products/product-api';
import { OrderPage } from './order-page';
import { makeOrder, stubDialogMethods } from './testing';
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

  describe('cancel', () => {
    /** 依完整文字找按鈕；「取消訂單」、「確定取消訂單」都含「取消」，不能用部分比對 */
    const button = (text: string) =>
      [...element.querySelectorAll<HTMLButtonElement>('button')].find(
        (b) => b.textContent?.trim() === text,
      );
    const dialog = () => element.querySelector('dialog')!;

    let restoreDialog: () => void;
    beforeEach(() => (restoreDialog = stubDialogMethods()));
    afterEach(() => restoreDialog());

    async function openAndConfirm() {
      button('取消訂單')!.click();
      await fixture.whenStable();
      button('確定取消訂單')!.click();
      await fixture.whenStable();
    }

    it('clickCancel_opensDialogWithOrderIdAndSendsNoRequestYet', async () => {
      await render();
      await flushOrder();

      button('取消訂單')!.click();
      await fixture.whenStable();

      expect(dialog().open).toBe(true);
      expect(dialog().textContent).toContain('20261223000001');
      http.expectNone('/api/orders/20261223000001/cancel');
    });

    it('confirmed_cancelsOrderShowsStatusAndRefreshesProducts', async () => {
      await render();
      await flushOrder();
      const invalidate = vi.spyOn(TestBed.inject(ProductApi), 'invalidateProducts');

      await openAndConfirm();
      expect(dialog().open).toBe(false);
      expect(button('取消中…')?.disabled).toBe(true);

      const request = http.expectOne('/api/orders/20261223000001/cancel');
      expect(request.request.method).toBe('POST');
      request.flush(makeOrder({ status: 'CANCELLED' }));
      await fixture.whenStable();

      expect(element.querySelector('.status-cancelled')?.textContent).toContain('已取消');
      expect(element.textContent).toContain('訂單已取消，商品數量已釋出');
      // 已取消就不能再取消，按鈕消失
      expect(button('取消訂單')).toBeUndefined();
      expect(invalidate).toHaveBeenCalled();
    });

    it('keepOrder_closesDialogWithoutRequest', async () => {
      await render();
      await flushOrder();

      button('取消訂單')!.click();
      await fixture.whenStable();
      button('保留訂單')!.click();
      await fixture.whenStable();

      expect(dialog().open).toBe(false);
      http.expectNone('/api/orders/20261223000001/cancel');
    });

    it('serverError_showsMessageAndKeepsButton', async () => {
      await render();
      await flushOrder();

      await openAndConfirm();
      http
        .expectOne('/api/orders/20261223000001/cancel')
        .flush(null, { status: 500, statusText: 'Server Error' });
      await fixture.whenStable();

      expect(element.textContent).toContain('取消失敗，請稍後再試一次');
      expect(button('取消訂單')?.disabled).toBe(false);
    });

    it('justPlacedThenCancelled_switchesToDetailView', async () => {
      await render(true);
      await flushOrder();

      await openAndConfirm();
      http.expectOne('/api/orders/20261223000001/cancel').flush(makeOrder({ status: 'CANCELLED' }));
      await fixture.whenStable();

      expect(element.querySelector('h1')?.textContent).toContain('訂單明細');
      expect(element.querySelector('app-checkout-steps')).toBeNull();
    });

    it('cancelledOrder_hasNoCancelButton', async () => {
      await render();
      http.expectOne('/api/orders/20261223000001').flush(makeOrder({ status: 'CANCELLED' }));
      await fixture.whenStable();

      expect(button('取消訂單')).toBeUndefined();
      expect(element.querySelector('dialog')).toBeNull();
    });
  });
});
