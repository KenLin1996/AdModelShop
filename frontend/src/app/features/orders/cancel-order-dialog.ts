import { Component, ElementRef, input, output, viewChild } from '@angular/core';

/**
 * 取消訂單的確認彈窗。用原生 <dialog> 的 showModal()：
 * 背景不能操作、焦點限制在彈窗內、按 Esc 關閉、關閉後焦點回到原本的按鈕，都由瀏覽器處理。
 * 按鈕不用「確定／取消」，避免「取消」到底是取消訂單還是取消這個動作的混淆。
 */
@Component({
  selector: 'app-cancel-order-dialog',
  template: `
    <dialog #dialog aria-labelledby="cancel-dialog-title" (click)="closeOnBackdrop($event)">
      <h2 id="cancel-dialog-title">確定要取消訂單嗎？</h2>
      <p>
        訂單 <span class="order-id">{{ orderId() }}</span>
      </p>
      <p>取消後無法復原，商品會釋出給其他人購買。</p>
      <div class="buttons">
        <!-- 預設焦點放在不會造成後果的「保留訂單」，按 Enter 不會誤取消 -->
        <button type="button" class="button button-secondary" autofocus (click)="close()">
          保留訂單
        </button>
        <button type="button" class="button button-danger" (click)="confirm()">確定取消訂單</button>
      </div>
    </dialog>
  `,
  styles: `
    dialog {
      width: min(100% - 2 * var(--space-4), 26rem);
      padding: var(--space-6);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-card);
      background: var(--color-surface);
      color: var(--color-text);
    }

    dialog::backdrop {
      background: rgb(0 0 0 / 0.5);
    }

    h2 {
      margin: 0 0 var(--space-3);
      font-size: var(--font-size-lg);
    }

    p {
      margin: 0 0 var(--space-2);
    }

    .order-id {
      font-family: var(--font-mono);
      font-weight: 700;
    }

    .buttons {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: var(--space-2);
      margin-top: var(--space-4);
    }

    /* 危險色在深色模式是淺紅，文字用卡片底色，深淺兩種模式對比都足夠 */
    .button-danger {
      border-color: var(--color-danger);
      background: var(--color-danger);
      color: var(--color-surface);
    }
  `,
})
export class CancelOrderDialog {
  readonly orderId = input.required<string>();
  readonly confirmed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(): void {
    this.dialog().nativeElement.showModal();
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected confirm(): void {
    this.close();
    this.confirmed.emit();
  }

  /** 點到彈窗外的遮罩也關閉；點在彈窗內容上時 target 是裡面的元素，不會觸發 */
  protected closeOnBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }
}
