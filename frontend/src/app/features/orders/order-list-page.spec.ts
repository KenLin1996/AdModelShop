import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OrderListPage } from './order-list-page';
import { makeOrder } from './testing';
import { provideTaiwanTimeZone } from '../../core/time-zone';

describe('OrderListPage', () => {
  let fixture: ComponentFixture<OrderListPage>;
  let element: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrderListPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTaiwanTimeZone(),
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(OrderListPage);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('loading_showsLoadingMessage', () => {
    expect(element.textContent).toContain('訂單資料載入中');
    http.expectOne('/api/orders').flush([]);
  });

  it('loaded_listsOrdersInApiOrderWithLinksToDetail', async () => {
    http
      .expectOne('/api/orders')
      .flush([
        makeOrder({ id: '20261223000002', total: 2400 }),
        makeOrder({ id: '20261223000001', quantity: 2 }),
      ]);
    await fixture.whenStable();

    expect(element.querySelector('.count')?.textContent).toContain('共 2 筆訂單');
    const links = Array.from(element.querySelectorAll<HTMLAnchorElement>('a.order'));
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/orders/20261223000002',
      '/orders/20261223000001',
    ]);
    expect(links[0].textContent).toContain('NT$ 2,400');
    expect(links[0].textContent).toContain('已成立（待付款）');
    expect(links[0].textContent).toContain('2026/12/23 13:09');
    expect(links[1].textContent).toContain('× 2 盒');
  });

  it('noOrders_showsEmptyStateWithLinkToProducts', async () => {
    http.expectOne('/api/orders').flush([]);
    await fixture.whenStable();

    const empty = element.querySelector('.empty');
    expect(empty?.textContent).toContain('還沒有訂單');
    expect(empty?.querySelector('a')?.getAttribute('href')).toBe('/products');
    expect(element.querySelector('.count')).toBeNull();
  });

  it('serverError_retrySendsNewRequest', async () => {
    http.expectOne('/api/orders').flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    expect(element.textContent).toContain('訂單資料載入失敗');

    [...element.querySelectorAll('button')]
      .find((b) => b.textContent?.includes('重新載入'))!
      .click();
    await fixture.whenStable();

    http.expectOne('/api/orders').flush([makeOrder()]);
    await fixture.whenStable();
    expect(element.querySelectorAll('a.order')).toHaveLength(1);
  });
});
