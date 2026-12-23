import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProductCard } from './product-card';
import { Product } from '../product.models';
import { makeProduct } from '../testing';

describe('ProductCard', () => {
  async function render(product: Product): Promise<HTMLElement> {
    await TestBed.configureTestingModule({
      imports: [ProductCard],
      providers: [provideRouter([])],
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
    expect(element.textContent).toContain('販售中');
    expect(element.querySelector('a')?.getAttribute('href')).toBe('/products/P001');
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
    expect(element.textContent).toContain('2027/01/01 10:00 開賣');
  });

  it('soldOut_hasNoLinkAndShowsSoldOut', async () => {
    const element = await render(makeProduct({ status: 'SOLD_OUT', stock: 0 }));

    expect(element.querySelector('a')).toBeNull();
    expect(element.querySelector('[aria-disabled="true"]')?.textContent).toContain('已售完');
  });
});
