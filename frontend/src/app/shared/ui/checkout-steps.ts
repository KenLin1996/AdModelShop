import { Component, input } from '@angular/core';

const STEPS = ['選擇商品', '確認訂單', '訂單成立'] as const;

/**
 * 結帳步驟指示，三步對應題目的 Step 1～3。
 * 只用來顯示進度，不能點：回上一步要經過「修改數量」，才會重新檢核。
 */
@Component({
  selector: 'app-checkout-steps',
  template: `
    <ol class="steps" aria-label="結帳步驟">
      @for (label of steps; track label; let index = $index) {
        <li
          class="step"
          [class.done]="index + 1 < current()"
          [class.current]="index + 1 === current()"
          [attr.aria-current]="index + 1 === current() ? 'step' : null"
        >
          <span class="number" aria-hidden="true">{{
            index + 1 < current() ? '✓' : index + 1
          }}</span>
          <span class="label">{{ label }}</span>
          @if (index + 1 < current()) {
            <span class="visually-hidden">（已完成）</span>
          }
        </li>
      }
    </ol>
  `,
  styles: `
    :host {
      display: block;
      margin-bottom: var(--space-6);
    }

    .steps {
      display: flex;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .step {
      display: flex;
      flex: 1;
      flex-direction: column;
      align-items: center;
      gap: var(--space-1);
      position: relative;
      color: var(--color-text-muted);
      font-size: var(--font-size-sm);
      text-align: center;
    }

    /* 步驟之間的連接線：畫在每一步圓圈的左側，第一步不畫 */
    .step + .step::before {
      content: '';
      position: absolute;
      top: 1rem;
      right: 50%;
      width: 100%;
      height: 2px;
      background: var(--color-border);
    }

    .step.done::before,
    .step.current::before {
      background: var(--color-primary);
    }

    .number {
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 2rem;
      height: 2rem;
      border: 2px solid var(--color-border);
      border-radius: 50%;
      background: var(--color-bg);
      font-weight: 700;
    }

    .done .number,
    .current .number {
      border-color: var(--color-primary);
      background: var(--color-primary);
      color: var(--color-on-primary);
    }

    .current {
      color: var(--color-text);
      font-weight: 700;
    }
  `,
})
export class CheckoutSteps {
  /** 目前在第幾步（1～3） */
  readonly current = input.required<1 | 2 | 3>();

  protected readonly steps = STEPS;
}
