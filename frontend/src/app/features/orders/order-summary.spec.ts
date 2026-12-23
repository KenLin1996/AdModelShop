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

  const cell = (element: HTMLElement, label: string) =>
    element.querySelector(`td[data-label="${label}"]`)?.textContent?.trim();

  it('showsAmountsFromBackendWithThousandsSeparator', async () => {
    const element = await render(
      makeOrder({ unitPrice: 1200, quantity: 2, subtotal: 2400, shippingFee: 0, total: 2400 }),
    );

    expect(cell(element, '單價')).toBe('NT$ 1,200');
    expect(cell(element, '數量')).toBe('2');
    expect(cell(element, '小計')).toBe('NT$ 2,400');
    expect(cell(element, '總額')).toBe('NT$ 2,400');
  });

  it('zeroShippingFee_showsFreeShipping', async () => {
    const element = await render(makeOrder({ shippingFee: 0 }));

    expect(cell(element, '運費')).toBe('免運');
  });

  it('shippingFee_showsAmount', async () => {
    const element = await render(makeOrder({ shippingFee: 100 }));

    expect(cell(element, '運費')).toBe('NT$ 100');
  });
});
