import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTaiwanTimeZone } from '../../core/time-zone';
import { OrderPage } from './order-page';
import { makeOrder } from './testing';

describe('OrderPage', () => {
  let fixture: ComponentFixture<OrderPage>;
  let element: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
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
    fixture = TestBed.createComponent(OrderPage);
    fixture.componentRef.setInput('id', '20261223000001');
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('loaded_showsOrderIdStatusAndTaiwanTime', async () => {
    http.expectOne('/api/orders/20261223000001').flush(makeOrder());
    await fixture.whenStable();

    expect(element.textContent).toContain('訂單已成立');
    expect(element.textContent).toContain('20261223000001');
    expect(element.textContent).toContain('已成立（待付款）');
    expect(element.textContent).toContain('2026/12/23 13:09:06');
  });

  it('notFound_showsMessageWithoutRetry', async () => {
    http
      .expectOne('/api/orders/20261223000001')
      .flush(null, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    expect(element.textContent).toContain('找不到這筆訂單');
    expect(element.textContent).not.toContain('重新載入');
  });

  it('serverError_retrySendsNewRequest', async () => {
    http
      .expectOne('/api/orders/20261223000001')
      .flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();

    [...element.querySelectorAll('button')]
      .find((b) => b.textContent?.includes('重新載入'))!
      .click();
    await fixture.whenStable();

    http.expectOne('/api/orders/20261223000001').flush(makeOrder());
    await fixture.whenStable();
    expect(element.textContent).toContain('訂單已成立');
  });
});
