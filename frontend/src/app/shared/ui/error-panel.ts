import { Component, input, output } from '@angular/core';

/**
 * 頁面層級的錯誤區塊：錯誤訊息＋重試按鈕。
 * 其他動作（例如「回商品列表」）用內容投影放進來，由各頁決定。
 */
@Component({
  selector: 'app-error-panel',
  template: `
    <p class="alert alert-error">{{ message() }}</p>
    <div class="actions">
      @if (retryLabel(); as label) {
        <button type="button" class="button button-primary" (click)="retry.emit()">
          {{ label }}
        </button>
      }
      <ng-content />
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-3);
    }

    .alert {
      margin: 0;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }
  `,
})
export class ErrorPanel {
  readonly message = input.required<string>();
  /** 設為 null 時不顯示重試按鈕（例如找不到資料，重試也沒用） */
  readonly retryLabel = input<string | null>('重新載入');

  readonly retry = output<void>();
}
