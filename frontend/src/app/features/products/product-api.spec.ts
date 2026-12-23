import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ProductApi } from './product-api';
import { SAMPLE_PRODUCTS } from './testing';

describe('ProductApi', () => {
  let api: ProductApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(ProductApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('getProducts_calledTwice_sendsOneRequestAndSharesResult', () => {
    const results: number[] = [];

    api.getProducts().subscribe((products) => results.push(products.length));
    http.expectOne('/api/products').flush(SAMPLE_PRODUCTS);
    // 第二次（例如從其他頁回到列表頁）直接拿快取，不會再發請求；http.verify() 會檢查沒有多的請求
    api.getProducts().subscribe((products) => results.push(products.length));

    expect(results).toEqual([4, 4]);
  });

  it('getProducts_concurrentSubscribers_sendsOneRequest', () => {
    api.getProducts().subscribe();
    api.getProducts().subscribe();

    http.expectOne('/api/products').flush(SAMPLE_PRODUCTS);
  });

  it('getProducts_afterError_retriesWithNewRequest', () => {
    let failed = false;
    api.getProducts().subscribe({ error: () => (failed = true) });
    http.expectOne('/api/products').flush(null, { status: 500, statusText: 'Server Error' });

    let count = 0;
    api.getProducts().subscribe((products) => (count = products.length));
    http.expectOne('/api/products').flush(SAMPLE_PRODUCTS);

    expect(failed).toBe(true);
    expect(count).toBe(4);
  });

  it('invalidateProducts_nextCall_sendsNewRequest', () => {
    api.getProducts().subscribe();
    http.expectOne('/api/products').flush(SAMPLE_PRODUCTS);

    api.invalidateProducts();
    api.getProducts().subscribe();

    http.expectOne('/api/products').flush(SAMPLE_PRODUCTS);
  });
});
