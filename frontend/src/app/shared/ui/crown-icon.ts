import { Component } from '@angular/core';

/**
 * VIP 用的皇冠圖示：頂欄的會員標籤與商品的「VIP 會員限定」標籤共用，讓兩者看得出是同一件事。
 * 一律搭配文字使用，所以對螢幕閱讀器隱藏；顏色跟隨外層文字色（currentColor）。
 */
@Component({
  selector: 'app-crown-icon',
  template: `
    <!-- viewBox 裁到皇冠本身的範圍，小尺寸時圖形不會因為四周留白而顯得太小 -->
    <svg viewBox="2.5 4.5 19 14" aria-hidden="true" focusable="false">
      <path d="M3 18 4.5 7.5 9.5 12 12 5 14.5 12 19.5 7.5 21 18Z" fill="currentColor" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }

    svg {
      width: 1.1em;
      height: 0.8em;
    }
  `,
})
export class CrownIcon {}
