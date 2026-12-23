import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MAX_RETRIES, RETRY_DELAY_MS, retryInterceptor } from './retry.interceptor';

describe('retryInterceptor', () => {
  let client: HttpClient;
  let http: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([retryInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  const fail = (url: string, status: number) =>
    http.expectOne(url).flush(null, { status, statusText: 'Error' });
  /** 網路斷線時 HttpClient 收到的是 status 0 */
  const networkError = (url: string) =>
    http.expectOne(url).error(new ProgressEvent('error'), { status: 0 });

  it('get_transientErrorThenSuccess_retriesAfterDelayAndReturnsData', () => {
    let result: unknown;
    client.get('/api/products').subscribe((data) => (result = data));

    fail('/api/products', 503);
    // 還沒到等待時間就不會重送
    vi.advanceTimersByTime(RETRY_DELAY_MS - 1);
    http.expectNone('/api/products');

    vi.advanceTimersByTime(1);
    http.expectOne('/api/products').flush([{ code: 'P001' }]);

    expect(result).toEqual([{ code: 'P001' }]);
  });

  it('get_networkError_retriesWithIncreasingDelay', () => {
    let result: unknown;
    client.get('/api/products').subscribe((data) => (result = data));

    networkError('/api/products');
    vi.advanceTimersByTime(RETRY_DELAY_MS);
    networkError('/api/products');
    // 第二次重試要等兩倍時間
    vi.advanceTimersByTime(RETRY_DELAY_MS);
    http.expectNone('/api/products');
    vi.advanceTimersByTime(RETRY_DELAY_MS);
    http.expectOne('/api/products').flush([]);

    expect(result).toEqual([]);
  });

  it('get_alwaysFailing_givesUpAfterMaxRetriesWithLastError', () => {
    let error: { status?: number } | undefined;
    client.get('/api/products').subscribe({ error: (e: { status: number }) => (error = e) });

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      fail('/api/products', 504);
      vi.advanceTimersByTime((attempt + 1) * RETRY_DELAY_MS);
    }

    http.expectNone('/api/products');
    expect(error?.status).toBe(504);
  });

  it.each([400, 401, 404, 429, 500])('get_status%i_doesNotRetry', (status) => {
    let error: { status?: number } | undefined;
    client.get('/api/products').subscribe({ error: (e: { status: number }) => (error = e) });

    fail('/api/products', status);
    vi.advanceTimersByTime(MAX_RETRIES * 10 * RETRY_DELAY_MS);

    http.expectNone('/api/products');
    expect(error?.status).toBe(status);
  });

  it('post_transientError_doesNotRetry', () => {
    let error: { status?: number } | undefined;
    client.post('/api/orders', {}).subscribe({ error: (e: { status: number }) => (error = e) });

    fail('/api/orders', 503);
    vi.advanceTimersByTime(MAX_RETRIES * 10 * RETRY_DELAY_MS);

    http.expectNone('/api/orders');
    expect(error?.status).toBe(503);
  });
});
