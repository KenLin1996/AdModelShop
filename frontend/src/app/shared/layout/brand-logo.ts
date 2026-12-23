import { Component } from '@angular/core';

/**
 * 沿用「模型工坊」網站的標誌，讓兩個網站看得出是同一個系列。
 * 顏色用全站的 CSS 變數，深色模式時會跟著換色。
 * 標誌旁邊一定有店名文字，所以對螢幕閱讀器隱藏，避免重複念兩次。
 */
@Component({
  selector: 'app-brand-logo',
  template: `
    <svg viewBox="-130 -130 260 260" aria-hidden="true" focusable="false">
      <rect
        x="-117"
        y="-117"
        width="234"
        height="234"
        rx="20"
        fill="none"
        stroke="var(--color-text)"
        stroke-width="10"
      />
      <line x1="0" y1="-117" x2="0" y2="117" stroke="var(--color-text)" stroke-width="7" />
      <line
        x1="-58"
        y1="-117"
        x2="-58"
        y2="-94"
        stroke="var(--color-text)"
        stroke-width="4"
        stroke-linecap="round"
      />
      <line
        x1="-46"
        y1="-32"
        x2="0"
        y2="-32"
        stroke="var(--color-text)"
        stroke-width="4"
        stroke-linecap="round"
      />
      <line
        x1="-86.5"
        y1="86"
        x2="-86.5"
        y2="117"
        stroke="var(--color-text)"
        stroke-width="4"
        stroke-linecap="round"
      />
      <line
        x1="58"
        y1="-117"
        x2="58"
        y2="-94"
        stroke="var(--color-text)"
        stroke-width="4"
        stroke-linecap="round"
      />
      <line
        x1="10"
        y1="-44"
        x2="48"
        y2="-44"
        stroke="var(--color-text)"
        stroke-width="4"
        stroke-linecap="round"
      />
      <line
        x1="58"
        y1="95"
        x2="58"
        y2="117"
        stroke="var(--color-text)"
        stroke-width="4"
        stroke-linecap="round"
      />
      <g transform="translate(-58,-95) scale(0.95)">
        <path fill="var(--color-text)" d="M0,0 C-9,18 -17,38 -15,58 L15,58 C17,38 9,18 0,0 Z" />
        <line x1="0" y1="9" x2="0" y2="58" stroke="var(--color-bg)" stroke-width="2.5" />
        <path
          d="M-4,70 Q-20,135 -30,190"
          stroke="var(--color-text)"
          stroke-width="12"
          stroke-linecap="round"
          fill="none"
        />
        <path
          d="M4,70 Q20,135 30,190"
          stroke="var(--color-text)"
          stroke-width="12"
          stroke-linecap="round"
          fill="none"
        />
        <path
          d="M-15.8,120.4 Q-24,157 -30,190"
          stroke="var(--color-primary)"
          stroke-width="19"
          stroke-linecap="round"
          fill="none"
        />
        <path
          d="M15.8,120.4 Q24,157 30,190"
          stroke="var(--color-primary)"
          stroke-width="19"
          stroke-linecap="round"
          fill="none"
        />
        <path
          d="M-11.6,102 Q0,124 11.6,102"
          stroke="var(--color-text)"
          stroke-width="3.5"
          fill="none"
          stroke-linecap="round"
        />
        <circle fill="var(--color-text)" cx="0" cy="66" r="12.5" />
        <circle fill="var(--color-bg)" cx="0" cy="66" r="4.5" />
      </g>
      <g transform="translate(58,-95) scale(0.95)">
        <path fill="var(--color-primary)" d="M0,0 C-7,12 -10,26 -9,42 L9,42 C10,26 7,12 0,0 Z" />
        <rect fill="var(--color-text)" x="-10.5" y="42" width="21" height="25" rx="2.5" />
        <line x1="-10.5" y1="51" x2="10.5" y2="51" stroke="var(--color-bg)" stroke-width="2.2" />
        <path fill="var(--color-text)" d="M-8,67 L8,67 L4.5,193 Q0,201 -4.5,193 Z" />
      </g>
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      flex: none;
    }

    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class BrandLogo {}
