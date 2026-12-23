import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CancelOrderDialog } from './cancel-order-dialog';
import { stubDialogMethods } from './testing';

describe('CancelOrderDialog', () => {
  let fixture: ComponentFixture<CancelOrderDialog>;
  let dialog: HTMLDialogElement;
  let confirmed: number;
  let restoreDialog: () => void;

  afterEach(() => restoreDialog());

  beforeEach(async () => {
    restoreDialog = stubDialogMethods();

    fixture = TestBed.createComponent(CancelOrderDialog);
    fixture.componentRef.setInput('orderId', '20261223000001');
    confirmed = 0;
    fixture.componentInstance.confirmed.subscribe(() => confirmed++);
    await fixture.whenStable();
    dialog = fixture.nativeElement.querySelector('dialog');
    fixture.componentInstance.open();
  });

  const button = (text: string) =>
    [...dialog.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => b.textContent?.trim() === text,
    )!;

  it('open_showsModalWithOrderIdAndSafeDefaultFocus', () => {
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain('20261223000001');
    // 預設焦點在「保留訂單」，按 Enter 不會誤取消
    expect(button('保留訂單').hasAttribute('autofocus')).toBe(true);
  });

  it('confirm_closesAndEmitsOnce', () => {
    button('確定取消訂單').click();

    expect(dialog.open).toBe(false);
    expect(confirmed).toBe(1);
  });

  it('keepOrder_closesWithoutEmitting', () => {
    button('保留訂單').click();

    expect(dialog.open).toBe(false);
    expect(confirmed).toBe(0);
  });

  it('clickOnBackdrop_closes', () => {
    // 點遮罩時事件的 target 是 dialog 本身
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(dialog.open).toBe(false);
    expect(confirmed).toBe(0);
  });

  it('clickInsideContent_staysOpen', () => {
    dialog.querySelector('h2')!.click();

    expect(dialog.open).toBe(true);
  });
});
