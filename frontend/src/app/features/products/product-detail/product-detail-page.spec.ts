import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { storeSession } from '../../../core/auth/testing';
import { ProductDetail } from '../product.models';
import { makeProductDetail } from '../testing';
import { ProductDetailPage } from './product-detail-page';
import { provideTaiwanTimeZone } from '../../../core/time-zone';

describe('ProductDetailPage', () => {
  let fixture: ComponentFixture<ProductDetailPage>;
  let element: HTMLElement;
  let http: HttpTestingController;
  let navigate: ReturnType<typeof vi.spyOn>;

  async function render(product: ProductDetail, memberTier: 'VIP' | 'REGULAR' = 'VIP') {
    storeSession({ user: { name: '測試', maskedEmail: 't**@example.com', memberTier } });
    await TestBed.configureTestingModule({
      imports: [ProductDetailPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTaiwanTimeZone(),
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(ProductDetailPage);
    fixture.componentRef.setInput('code', product.code);
    element = fixture.nativeElement;
    await fixture.whenStable();
    http.expectOne(`/api/products/${product.code}`).flush(product);
    await fixture.whenStable();
  }

  afterEach(() => {
    http.verify();
    sessionStorage.clear();
  });

  const input = () => element.querySelector<HTMLInputElement>('#quantity')!;
  const submitButton = () => element.querySelector<HTMLButtonElement>('button[type="submit"]')!;

  async function enterQuantity(value: string) {
    input().value = value;
    input().dispatchEvent(new Event('input'));
    input().dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  it('onSale_showsMaxPurchasableHint', async () => {
    await render(makeProductDetail({ remainingLimit: 2, stock: 300 }));

    expect(element.textContent).toContain('最多可購買 2 盒');
    expect(input().disabled).toBe(false);
  });

  it('onSale_showsShippingRuleFromApi', async () => {
    await render(makeProductDetail({ shipping: { fee: 120, freeThreshold: 3000 } }));

    expect(element.querySelector('.shipping')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      '滿 NT$ 3,000 免運，未滿酌收運費 NT$ 120',
    );
  });

  it('overMax_showsErrorAndDoesNotNavigate', async () => {
    await render(makeProductDetail({ remainingLimit: 2 }));

    await enterQuantity('3');
    submitButton().click();
    await fixture.whenStable();

    expect(element.querySelector('.field-error')?.textContent).toContain('最多只能購買 2 盒');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('decimal_showsIntegerError', async () => {
    await render(makeProductDetail());

    await enterQuantity('1.5');

    expect(element.querySelector('.field-error')?.textContent).toContain('請輸入整數');
  });

  it('validQuantity_navigatesToConfirmWithQueryParams', async () => {
    await render(makeProductDetail({ code: 'P002' }));

    await enterQuantity('2');
    submitButton().click();

    expect(navigate).toHaveBeenCalledWith(['/checkout/confirm'], {
      queryParams: { product: 'P002', quantity: 2 },
    });
  });

  it('vipOnlyForRegularMember_replacesFormWithReasonAndCategoryLink', async () => {
    await render(makeProductDetail({ vipOnly: true, category: 'TANK' }), 'REGULAR');

    expect(element.querySelector('.blocked')?.textContent).toContain('此商品限 VIP 會員購買');
    expect(element.querySelector('form')).toBeNull();
    const link = element.querySelector<HTMLAnchorElement>('.blocked a');
    expect(link?.textContent).toContain('看看其他戰車');
    expect(link?.getAttribute('href')).toBe('/products?category=tank');
  });

  it('vipOnlyNotOnSaleForRegularMember_showsMemberOnlyFirst', async () => {
    await render(
      makeProductDetail({
        vipOnly: true,
        status: 'NOT_ON_SALE_YET',
        saleStartsAt: '2027-01-15T02:00:00+00:00',
      }),
      'REGULAR',
    );

    expect(element.querySelector('.notice-title')?.textContent).toContain('VIP 會員限定');
    // 開賣時間仍列在下方規格表，使用者知道什麼時候開賣
    expect(element.querySelector('.specs')?.textContent).toContain('2027/01/15 10:00（台灣時間）');
  });

  it('notOnSaleYet_showsSaleTimeInTaiwanTime', async () => {
    await render(
      makeProductDetail({ status: 'NOT_ON_SALE_YET', saleStartsAt: '2027-01-01T02:00:00+00:00' }),
    );

    expect(element.querySelector('.blocked')?.textContent).toContain(
      '2027/01/01 10:00（台灣時間）',
    );
  });

  it('limitReached_showsPurchasedQuantity', async () => {
    await render(makeProductDetail({ purchaseLimit: 2, purchasedQuantity: 2, remainingLimit: 0 }));

    expect(element.querySelector('.notice-title')?.textContent).toContain('已達購買上限');
    expect(element.querySelector('.stock-info')?.textContent).toContain('您已購買');
  });

  it('stepper_staysWithinOneAndMax', async () => {
    await render(makeProductDetail({ remainingLimit: 2 }));
    const [minus, plus] = Array.from(element.querySelectorAll<HTMLButtonElement>('.step'));

    expect(minus.disabled).toBe(true);
    plus.click();
    await fixture.whenStable();
    expect(input().value).toBe('2');
    expect(plus.disabled).toBe(true);

    minus.click();
    await fixture.whenStable();
    expect(input().value).toBe('1');
  });

  it('specs_hideSaleTimeWhenProductHasNone', async () => {
    await render(makeProductDetail({ code: 'P002', scale: '1/72', saleStartsAt: null }));

    const specs = element.querySelector('.specs')?.textContent ?? '';
    expect(specs).toContain('P002');
    expect(specs).toContain('1/72');
    expect(specs).not.toContain('開賣時間');
  });

  it('notFound_showsMessageWithoutRetry', async () => {
    storeSession();
    await TestBed.configureTestingModule({
      imports: [ProductDetailPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTaiwanTimeZone(),
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProductDetailPage);
    fixture.componentRef.setInput('code', 'P999');
    element = fixture.nativeElement;
    await fixture.whenStable();

    http.expectOne('/api/products/P999').flush(null, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    expect(element.textContent).toContain('找不到這個商品');
    expect(element.textContent).not.toContain('重新載入');
  });
});
