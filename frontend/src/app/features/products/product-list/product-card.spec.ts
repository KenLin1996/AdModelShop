import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProductCard } from './product-card';
import { Product } from '../product.models';
import { makeProduct } from '../testing';
import { provideTaiwanTimeZone } from '../../../core/time-zone';

describe('ProductCard', () => {
  async function render(product: Product): Promise<HTMLElement> {
    await TestBed.configureTestingModule({
      imports: [ProductCard],
      providers: [provideRouter([]), provideTaiwanTimeZone()],
    }).compileComponents();
    const fixture = TestBed.createComponent(ProductCard);
    fixture.componentRef.setInput('product', product);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  it('onSale_showsPriceStockLimitAndLinkToDetail', async () => {
    const element = await render(makeProduct({ price: 1200, stock: 300, purchaseLimit: 3 }));

    expect(element.textContent).toContain('NT$ 1,200');
    expect(element.textContent).toContain('300 盒');
    // 「販售中」是正常狀態，不顯示標籤，只標示例外狀況
    expect(element.querySelector('.badge')).toBeNull();
    const link = element.querySelector('a');
    expect(link?.getAttribute('href')).toBe('/products/P001');
    expect(link?.classList).toContain('button-primary');
    expect(element.querySelector('img')?.getAttribute('alt')).toBe('1/35 二戰德軍 虎式戰車');
  });

  it('vipOnly_showsBadge', async () => {
    const element = await render(makeProduct({ vipOnly: true }));

    expect(element.textContent).toContain('VIP 會員限定');
  });

  it('notOnSaleYet_showsSaleTimeInTaiwanTime', async () => {
    const element = await render(
      makeProduct({ status: 'NOT_ON_SALE_YET', saleStartsAt: '2027-01-01T02:00:00+00:00' }),
    );

    expect(element.textContent).toContain('尚未開賣');
    expect(element.querySelector('.sale-time')?.textContent).toContain(
      '2027/01/01 10:00（台灣時間）',
    );
  });

  it('soldOut_stillLinksToDetailWithSecondaryButton', async () => {
    const element = await render(makeProduct({ status: 'SOLD_OUT', stock: 0 }));

    expect(element.textContent).toContain('已售完');
    const link = element.querySelector('a');
    expect(link?.getAttribute('href')).toBe('/products/P001');
    expect(link?.classList).toContain('button-secondary');
    expect(link?.classList).not.toContain('button-primary');
  });
});
