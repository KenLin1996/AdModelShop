import { Component } from '@angular/core';

/**
 * 紙盒線條圖示，用在「沒有訂單」這類空狀態，呼應模型套件的盒子。
 * 純裝飾，旁邊一定有文字說明，所以對螢幕閱讀器隱藏；顏色與大小跟隨外層（currentColor、1em）。
 */
@Component({
  selector: 'app-box-icon',
  host: { 'aria-hidden': 'true' },
  template: `
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      focusable="false"
    >
      <path d="M12 3 20 7.5V16.5L12 21 4 16.5V7.5Z" />
      <path d="M4 7.5 12 12 20 7.5M12 12V21M8 5.25 16 9.75" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
    }

    svg {
      width: 1em;
      height: 1em;
    }
  `,
})
export class BoxIcon {}
