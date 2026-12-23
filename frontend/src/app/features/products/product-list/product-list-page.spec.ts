import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { ProductCard } from './product-card';
import { ProductListPage } from './product-list-page';
import { SAMPLE_PRODUCTS } from '../testing';

describe('ProductListPage', () => {
  let fixture: ComponentFixture<ProductListPage>;
  let element: HTMLElement;
  let http: HttpTestingController;
  let navigate: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductListPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(ProductListPage);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  const cardNames = () =>
    [...element.querySelectorAll('app-product-card h2')].map((h) => h.textContent?.trim());
  const filterButton = (label: string) =>
    [...element.querySelectorAll<HTMLButtonElement>('.filter')].find((b) =>
      b.textContent?.includes(label),
    )!;

  it('beforeResponse_showsLoadingSkeleton', () => {
    expect(element.querySelector('[aria-busy="true"]')).not.toBeNull();

    http.expectOne('/api/products').flush(SAMPLE_PRODUCTS);
  });

  it('loaded_showsAllProductsAndCategoryCounts', async () => {
    http.expectOne('/api/products').flush(SAMPLE_PRODUCTS);
    await fixture.whenStable();

    expect(cardNames()).toHaveLength(4);
    expect(filterButton('全部').textContent).toContain('4');
    expect(filterButton('戰車').textContent).toContain('2');
    expect(filterButton('全部').getAttribute('aria-pressed')).toBe('true');
  });

  it('categoryInput_filtersProductsAndMarksButtonPressed', async () => {
    http.expectOne('/api/products').flush(SAMPLE_PRODUCTS);
    fixture.componentRef.setInput('category', 'tank');
    await fixture.whenStable();

    expect(cardNames()).toEqual(['1/35 二戰德軍 虎式戰車', '雪曼戰車']);
    expect(filterButton('戰車').getAttribute('aria-pressed')).toBe('true');
    expect(filterButton('全部').getAttribute('aria-pressed')).toBe('false');
  });

  it('switchCategory_priorityOfReusedCardNeverChanges', async () => {
    const priorities = () =>
      Object.fromEntries(
        fixture.debugElement
          .queryAll(By.directive(ProductCard))
          .map((card) => [
            card.componentInstance.product().code,
            card.componentInstance.priority(),
          ]),
      );
    http.expectOne('/api/products').flush(SAMPLE_PRODUCTS);
    await fixture.whenStable();
    expect(priorities()).toEqual({ P001: true, P002: true, P003: false, P004: false });

    // 篩選後 P004 排到第 2 個，但 priority 仍維持 false，避免 NgOptimizedImage 的 NG02953 錯誤
    fixture.componentRef.setInput('category', 'tank');
    await fixture.whenStable();
    expect(priorities()).toEqual({ P001: true, P004: false });
  });

  it('clickFilter_updatesQueryParam', async () => {
    http.expectOne('/api/products').flush(SAMPLE_PRODUCTS);
    await fixture.whenStable();

    filterButton('戰艦').click();

    expect(navigate).toHaveBeenCalledWith([], {
      queryParams: { category: 'battleship' },
      queryParamsHandling: 'merge',
    });
  });

  it('categoryWithNoProducts_showsEmptyMessageForCategory', async () => {
    http
      .expectOne('/api/products')
      .flush(SAMPLE_PRODUCTS.filter((p) => p.category !== 'BATTLESHIP'));
    fixture.componentRef.setInput('category', 'battleship');
    await fixture.whenStable();

    expect(element.textContent).toContain('這個類別目前沒有商品');
  });

  it('noProducts_showsEmptyMessage', async () => {
    http.expectOne('/api/products').flush([]);
    await fixture.whenStable();

    expect(element.textContent).toContain('目前沒有販售中的商品');
  });

  it('error_showsMessageAndReloadSendsNewRequest', async () => {
    http.expectOne('/api/products').flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();

    expect(element.textContent).toContain('商品資料載入失敗');
    [...element.querySelectorAll<HTMLButtonElement>('button')]
      .find((b) => b.textContent?.includes('重新載入'))!
      .click();
    await fixture.whenStable();

    http.expectOne('/api/products').flush(SAMPLE_PRODUCTS);
    await fixture.whenStable();
    expect(cardNames()).toHaveLength(4);
  });
});
