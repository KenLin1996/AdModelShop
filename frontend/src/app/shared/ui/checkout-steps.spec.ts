import { TestBed } from '@angular/core/testing';
import { CheckoutSteps } from './checkout-steps';

describe('CheckoutSteps', () => {
  async function render(current: 1 | 2 | 3): Promise<HTMLElement[]> {
    const fixture = TestBed.createComponent(CheckoutSteps);
    fixture.componentRef.setInput('current', current);
    await fixture.whenStable();
    return Array.from(fixture.nativeElement.querySelectorAll('li'));
  }

  it('marksEarlierStepsDoneAndCurrentStep', async () => {
    const [first, second, third] = await render(2);

    expect(first.classList).toContain('done');
    expect(first.querySelector('.number')?.textContent?.trim()).toBe('✓');
    // 打勾只是圖示，補上文字讓螢幕閱讀器知道已完成
    expect(first.textContent).toContain('（已完成）');

    expect(second.getAttribute('aria-current')).toBe('step');
    expect(second.textContent).toContain('確認訂單');

    expect(third.classList).not.toContain('done');
    expect(third.hasAttribute('aria-current')).toBe(false);
  });

  it('lastStep_marksAllPreviousStepsDone', async () => {
    const steps = await render(3);

    expect(steps.filter((step) => step.classList.contains('done'))).toHaveLength(2);
    expect(steps[2].getAttribute('aria-current')).toBe('step');
  });
});
