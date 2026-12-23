import { TestBed } from '@angular/core/testing';
import { ProductBadges } from './product-badges';
import { Product } from './product.models';

describe('ProductBadges', () => {
  async function render(product: Pick<Product, 'vipOnly' | 'status'>): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(ProductBadges);
    fixture.componentRef.setInput('product', product);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  it('onSaleAndNotVipOnly_showsNoBadge', async () => {
    const element = await render({ vipOnly: false, status: 'ON_SALE' });

    expect(element.querySelectorAll('.badge')).toHaveLength(0);
  });

  it('vipOnly_showsVipBadgeWithCrown', async () => {
    const element = await render({ vipOnly: true, status: 'ON_SALE' });

    const badge = element.querySelector('.vip');
    expect(badge?.textContent).toContain('VIP 會員限定');
    expect(badge?.querySelector('app-crown-icon')).not.toBeNull();
    expect(element.querySelector('.status')).toBeNull();
  });

  it.each([
    ['NOT_ON_SALE_YET', '尚未開賣'],
    ['SOLD_OUT', '已售完'],
  ] as const)('%s_showsStatusBadgeWithMatchingColorClass', async (status, label) => {
    const element = await render({ vipOnly: false, status });

    const badge = element.querySelector('.status');
    expect(badge?.textContent?.trim()).toBe(label);
    expect(badge?.classList).toContain(`status-${status}`);
  });

  it('vipOnlyAndNotOnSale_showsBothBadges', async () => {
    const element = await render({ vipOnly: true, status: 'NOT_ON_SALE_YET' });

    const labels = Array.from(element.querySelectorAll('.badge')).map((b) => b.textContent?.trim());
    expect(labels).toEqual(['VIP 會員限定', '尚未開賣']);
  });
});
