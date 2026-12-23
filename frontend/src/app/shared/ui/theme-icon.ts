import { Component, input } from '@angular/core';

/**
 * 主題切換按鈕的圖示：深色模式顯示太陽（按下切到淺色），淺色模式顯示月亮。
 * 兩個圖示疊在同一格，用旋轉＋淡入淡出切換，換主題時看得出是「轉過去」。
 * 旁邊一定有按鈕文字，所以對螢幕閱讀器隱藏。
 */
@Component({
  selector: 'app-theme-icon',
  host: { 'aria-hidden': 'true', '[class.dark]': 'dark()' },
  template: `<span class="sun">☀</span><span class="moon">☾</span>`,
  styles: `
    :host {
      display: grid;
    }

    span {
      grid-area: 1 / 1;
      text-align: center;
      transition:
        transform 0.3s ease,
        opacity 0.3s ease;
    }

    .sun,
    :host(.dark) .moon {
      opacity: 0;
      transform: rotate(-90deg) scale(0.5);
    }

    :host(.dark) .sun {
      opacity: 1;
      transform: none;
    }

    /* 系統設定「減少動態效果」的使用者直接切換，不播動畫 */
    @media (prefers-reduced-motion: reduce) {
      span {
        transition: none;
      }
    }
  `,
})
export class ThemeIcon {
  readonly dark = input.required<boolean>();
}
