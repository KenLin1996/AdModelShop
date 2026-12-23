import { TestBed } from '@angular/core/testing';
import { OrderSummary } from './order-summary';
import { OrderAmounts } from './order.models';
import { makeOrder } from './testing';

describe('OrderSummary', () => {
  async function render(amounts: OrderAmounts): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(OrderSummary);
    fixture.componentRef.setInput('amounts', amounts);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  /** 依 dt 文字找對應的 dd，金額明細是「名稱：金額」的定義清單 */
  const amount = (element: HTMLElement, label: string) =>
    Array.from(element.querySelectorAll('.amounts > div'))
      .find((row) => row.querySelector('dt')?.textContent?.trim() === label)
      ?.querySelector('dd')
      ?.textContent?.trim();

  it('showsAmountsFromBackendWithThousandsSeparator', async () => {
    const element = await render(
      makeOrder({ unitPrice: 1200, quantity: 2, subtotal: 2400, shippingFee: 0, total: 2400 }),
    );

    expect(element.querySelector('.unit')?.textContent?.trim()).toBe('NT$ 1,200 × 2 盒');
    expect(amount(element, '小計')).toBe('NT$ 2,400');
    expect(amount(element, '總額')).toBe('NT$ 2,400');
  });

  it('zeroShippingFee_showsFreeShipping', async () => {
    const element = await render(makeOrder({ shippingFee: 0 }));

    expect(amount(element, '運費')).toBe('免運');
  });

  it('shippingFee_showsAmount', async () => {
    const element = await render(makeOrder({ shippingFee: 100 }));

    expect(amount(element, '運費')).toBe('NT$ 100');
  });
});
