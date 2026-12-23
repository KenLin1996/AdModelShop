import { TestBed } from '@angular/core/testing';
import { ErrorPanel } from './error-panel';

describe('ErrorPanel', () => {
  async function render(retryLabel?: string | null) {
    const fixture = TestBed.createComponent(ErrorPanel);
    fixture.componentRef.setInput('message', '載入失敗');
    if (retryLabel !== undefined) {
      fixture.componentRef.setInput('retryLabel', retryLabel);
    }
    await fixture.whenStable();
    return fixture;
  }

  it('default_showsMessageAndRetryButtonThatEmits', async () => {
    const fixture = await render();
    const element: HTMLElement = fixture.nativeElement;
    let retried = 0;
    fixture.componentInstance.retry.subscribe(() => retried++);

    element.querySelector('button')!.click();

    expect(element.textContent).toContain('載入失敗');
    expect(element.querySelector('button')?.textContent?.trim()).toBe('重新載入');
    expect(retried).toBe(1);
  });

  it('nullRetryLabel_hidesButton', async () => {
    const fixture = await render(null);

    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });
});
